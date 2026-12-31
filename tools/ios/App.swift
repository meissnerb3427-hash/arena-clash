import SwiftUI
import Capacitor

/// Start der iPhone-App. Ersetzt die Datei aus der Vorlage von Capacitor (tools/ios/bauen.sh).
@main
struct ArenaClashApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .defersSystemGestures(on: .all)   // Ein Wisch am Rand verlässt nicht mitten im Kampf die App: iOS will dann erst einen zweiten
                .onOpenURL { url in SceneDelegateProxy.shared.handle(openURL: url) }
        }
    }
}
