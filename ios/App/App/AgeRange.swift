import UIKit
import Capacitor
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif

// Age assurance with Apple's Declared Age Range API (iOS 26.2 and later). Some places, such as Texas, Utah and
// Louisiana, require apps to respect the age range Apple holds for each account. We ask only where Apple says the
// law applies (isEligibleForAgeFeatures), so everyone else never sees a prompt. The game turns chat with other
// players and friends off for minors (app.js, AGE). Needs the Declared Age Range capability (App.entitlements).
@objc(AgeRangePlugin)
public class AgeRangePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AgeRangePlugin"
    public let jsName = "AgeRange"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise)
    ]

    // Resolves { status }: "unregulated" (no age check needed here), "adult", "minor" (under 18),
    // "limited" (an adult account with parental communication limits), "declined", or "unavailable"
    // (older iOS, or the service couldn't answer).
    @objc func check(_ call: CAPPluginCall) {
        #if canImport(DeclaredAgeRange)
        if #available(iOS 26.2, *) {
            Task { @MainActor in
                do {
                    let eligible = try await AgeRangeService.shared.isEligibleForAgeFeatures
                    guard eligible else {
                        call.resolve(["status": "unregulated"])
                        return
                    }
                    guard let vc = self.bridge?.viewController else {
                        call.resolve(["status": "unavailable"])
                        return
                    }
                    let response = try await AgeRangeService.shared.requestAgeRange(ageGates: 18, in: vc)
                    switch response {
                    case let .sharing(range):
                        let limits = range.activeParentalControls.contains(.communicationLimits)
                        if let upper = range.upperBound, upper < 18 {
                            call.resolve(["status": "minor"])
                        } else {
                            call.resolve(["status": limits ? "limited" : "adult"])
                        }
                    case .declinedSharing:
                        call.resolve(["status": "declined"])
                    @unknown default:
                        call.resolve(["status": "unavailable"])
                    }
                } catch {
                    call.resolve(["status": "unavailable", "error": String(describing: error)])
                }
            }
            return
        }
        #endif
        call.resolve(["status": "unavailable"])
    }
}
