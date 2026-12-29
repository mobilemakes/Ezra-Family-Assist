import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                .statusBarHidden()
                .persistentSystemOverlays(.hidden) // the home bar fades while playing
                .defersSystemGestures(on: .all) // a thumb sliding off the edge should not leave the game
                .onAppear { UIApplication.shared.isIdleTimerDisabled = true } // the screen stays awake
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
