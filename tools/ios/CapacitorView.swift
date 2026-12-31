import SwiftUI
import UIKit
import WebKit
import Capacitor

/// Das Spiel (die Dateien aus dem Hauptordner) in einem Browserfenster, das den ganzen Bildschirm füllt.
struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> SpielController { SpielController() }
    func updateUIViewController(_ controller: SpielController, context: Context) {}
}

final class SpielController: CAPBridgeViewController {
    /// Läuft, bevor die Seite geladen wird. Fehlt ihr der Spielstand, legt die App ihre Sicherung zurück (siehe SpielPlugin.merken).
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SpielPlugin())
        guard let stand = UserDefaults.standard.string(forKey: SpielPlugin.fach),
              let json = try? JSONEncoder().encode([stand]),
              let text = String(data: json, encoding: .utf8) else { return }
        let js = "try{const k='arenaclash2_profile';if(!localStorage.getItem(k))localStorage.setItem(k,\(text)[0])}catch(e){}"
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    /// Der Bildschirm geht beim Spielen nicht von selbst aus.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        UIApplication.shared.isIdleTimerDisabled = true
    }
}

/// Was das Spiel (main.js) vom iPhone braucht: das Teilen-Menü, Einladungslinks der Form arenaclash://raum/CODE, Vibration und eine Sicherung des Spielstands.
/// Das Gegenstück für Android ist tools/android/SpielPlugin.java.
@objc(SpielPlugin)
final class SpielPlugin: CAPPlugin, CAPBridgedPlugin {
    static let fach = "spielstand"
    let identifier = "SpielPlugin"
    let jsName = "Spiel"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "teilen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "link", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "zittern", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "merken", returnType: CAPPluginReturnPromise)
    ]
    private var code = ""

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(linkKam(_:)), name: .capacitorOpenURL, object: nil)
    }

    /// Einladungslink angetippt. Läuft das Spiel schon, holt es sich den Code gleich, sonst beim Start.
    @objc private func linkKam(_ nachricht: Notification) {
        guard let inhalt = nachricht.object as? [String: Any], let url = inhalt["url"] as? URL, url.scheme == "arenaclash" else { return }
        let c = url.lastPathComponent.uppercased()
        guard c.range(of: "^[A-Z0-9]{5}$", options: .regularExpression) != nil else { return }
        code = c
        bridge?.eval(js: "window.acLink&&acLink()")
    }

    /// Raum-Code abholen (danach ist er weg).
    @objc func link(_ call: CAPPluginCall) {
        call.resolve(["code": code])
        code = ""
    }

    /// Text über das Teilen-Menü des iPhones verschicken.
    @objc func teilen(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        DispatchQueue.main.async {
            guard let seite = self.bridge?.viewController, seite.presentedViewController == nil else { call.reject("beschäftigt"); return }
            let menue = UIActivityViewController(activityItems: [text], applicationActivities: nil)
            if let p = menue.popoverPresentationController {   // iPad: Das Menü braucht dort eine Stelle, an der es hängt
                p.sourceView = seite.view
                p.sourceRect = CGRect(x: seite.view.bounds.midX, y: seite.view.bounds.midY, width: 1, height: 1)
                p.permittedArrowDirections = []
            }
            seite.present(menue, animated: true)
            call.resolve()
        }
    }

    /// Kurz vibrieren. Safari kann das nicht selbst.
    @objc func zittern(_ call: CAPPluginCall) {
        let ms = call.getInt("ms") ?? 30
        DispatchQueue.main.async { UIImpactFeedbackGenerator(style: ms > 55 ? .heavy : ms > 28 ? .medium : .light).impactOccurred() }
        call.resolve()
    }

    /// Spielstand zusätzlich bei der App sichern. iOS darf den Speicher von Webseiten leeren, wenn auf dem iPhone der Platz knapp wird.
    @objc func merken(_ call: CAPPluginCall) {
        if let text = call.getString("text"), text.count > 2 { UserDefaults.standard.set(text, forKey: Self.fach) }
        call.resolve()
    }
}
