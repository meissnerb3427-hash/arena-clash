import XCTest

/// Liest Aufträge aus einer Datei auf dem Mac (FINGER_DATEI), führt sie im Simulator aus und schreibt das Ergebnis daneben. tests/iphone.mjs schreibt die Aufträge.
/// Eine Zeile: Nummer Befehl Werte …   Punkte zählen ab der linken oberen Ecke der App, wie auf der Webseite.
/// Mit „schirm“ zählen sie ab der Ecke des Bildschirms: Auf dem überlasteten Mac meldet Apples Werkzeug die Lage der App manchmal gedreht und auf ein Drittel verkleinert
/// (gemessen am 1. Januar 2027 mit offenem Teilen-Menü). Dann landet jedes Tippen daneben, die Lage des Bildschirms stimmt trotzdem.
final class Finger: XCTestCase {
    @MainActor func testLauf() throws {
        continueAfterFailure = true
        let datei = URL(fileURLWithPath: ProcessInfo.processInfo.environment["FINGER_DATEI"] ?? "/tmp/arena-finger")
        let app = XCUIApplication(bundleIdentifier: "de.meiss.arenaclash"), brett = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        var letzte = 0
        let ende = Date().addingTimeInterval(1500)
        try "0 bereit".write(to: datei.appendingPathExtension("ok"), atomically: true, encoding: .utf8)
        while Date() < ende {
            guard let zeile = try? String(contentsOf: datei, encoding: .utf8), let nr = Int(zeile.split(separator: " ").first ?? ""), nr > letzte else {
                Thread.sleep(forTimeInterval: 0.05); continue
            }
            letzte = nr
            let teile = zeile.trimmingCharacters(in: .whitespacesAndNewlines).split(separator: " ").map(String.init), w = teile.dropFirst(2).map { Double($0) ?? 0 }
            func punkt(_ i: Int, _ wo: XCUIApplication? = nil) -> XCUICoordinate { (wo ?? app).coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: w[i], dy: w[i + 1])) }
            var antwort = "ok"
            switch teile[1] {
            case "starten": app.launch()
            case "tippen": punkt(0).tap()
            case "schirm": punkt(0, brett).tap()
            case "druecken": punkt(0).press(forDuration: w[2])
            case "ziehen": punkt(0).press(forDuration: 0.05, thenDragTo: punkt(2), withVelocity: .fast, thenHoldForDuration: w[4])
            case "drehen": XCUIDevice.shared.orientation = teile[2] == "hoch" ? .portrait : .landscapeLeft; Thread.sleep(forTimeInterval: 1.5)
            case "weg": XCUIDevice.shared.press(.home)
            case "her": app.activate()
            case "beenden": app.terminate()
            case "zustand": antwort = "\(app.state.rawValue)"
            case "knopf":     // Knopf einer Meldung von iOS drücken, wenn es ihn gibt: erst in der App suchen, dann auf dem Startbildschirm
                let name = teile.dropFirst(2).joined(separator: " "); antwort = "fehlt"
                for wo in [app, brett] { let k = wo.buttons[name].firstMatch; if k.waitForExistence(timeout: 1.5) { k.tap(); antwort = "ok"; break } }
            case "gibt":      // Ist etwas mit diesem Namen zu sehen? (Teilen-Menü)
                let name = teile.dropFirst(2).joined(separator: " ")
                antwort = app.descendants(matching: .any)[name].firstMatch.waitForExistence(timeout: 5) ? "ja" : "nein"
            case "baum": antwort = "App \(app.frame), Bildschirm \(brett.frame)\n" + String(app.debugDescription.prefix(6000)) + "\n=====\n" + String(brett.debugDescription.prefix(3000))
            case "ende": try "\(nr) ok".write(to: datei.appendingPathExtension("ok"), atomically: true, encoding: .utf8); return
            default: antwort = "unbekannt"
            }
            try "\(nr) \(antwort)".write(to: datei.appendingPathExtension("ok"), atomically: true, encoding: .utf8)
        }
    }
}
