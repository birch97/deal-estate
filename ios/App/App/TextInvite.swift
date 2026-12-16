import UIKit
import Capacitor
import MessageUI

// The game's own bridge view controller: identical to Capacitor's, plus the in-app plugins below.
class GameBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(TextInvitePlugin())
        bridge?.registerPluginInstance(AppleSignInPlugin())
        bridge?.registerPluginInstance(AgeRangePlugin())
    }
}

// "Text invite" in the room lobby: opens the iOS Messages compose sheet on top of the game, with the invite
// already written, like the invite buttons in other apps. The game stays on screen underneath, so the
// room stays live while the host picks who to send it to.
@objc(TextInvitePlugin)
public class TextInvitePlugin: CAPPlugin, CAPBridgedPlugin, MFMessageComposeViewControllerDelegate {
    public let identifier = "TextInvitePlugin"
    public let jsName = "TextInvite"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise)
    ]
    private var pending: CAPPluginCall?

    // Resolves { status: "sent" | "cancelled" | "failed" | "unavailable" }.
    @objc func send(_ call: CAPPluginCall) {
        let body = call.getString("body") ?? ""
        DispatchQueue.main.async {
            guard MFMessageComposeViewController.canSendText(), let host = self.bridge?.viewController else {
                call.resolve(["status": "unavailable"])
                return
            }
            self.pending?.resolve(["status": "cancelled"])
            let sheet = MFMessageComposeViewController()
            sheet.body = body
            sheet.messageComposeDelegate = self
            self.pending = call
            host.present(sheet, animated: true)
        }
    }

    public func messageComposeViewController(_ controller: MFMessageComposeViewController, didFinishWith result: MessageComposeResult) {
        controller.dismiss(animated: true)
        let status: String
        switch result {
        case .sent: status = "sent"
        case .cancelled: status = "cancelled"
        default: status = "failed"
        }
        pending?.resolve(["status": status])
        pending = nil
    }
}
