import UIKit
import Capacitor
import StoreKit

/// Hosts the game and gives it the shop below.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShopPlugin())
    }
}

/// One thing to buy, once: the Legendary spells. Apple holds the record, checks it and restores it.
@objc(ShopPlugin)
public class ShopPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShopPlugin"
    public let jsName = "Shop"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private static let legendary = "com.mobilemakes.christiansworldofmagic.legendary"
    private var updates: Task<Void, Never>?

    override public func load() {
        // Purchases that finish later, such as one a parent approves.
        updates = Task.detached {
            for await result in Transaction.updates {
                if case .verified(let transaction) = result { await transaction.finish() }
            }
        }
    }

    deinit { updates?.cancel() }

    private static func owned() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.productID == legendary, transaction.revocationDate == nil { return true }
        }
        return false
    }

    private static func state() async -> [String: Any] {
        let product = try? await Product.products(for: [legendary]).first
        return ["owned": await owned(), "price": product?.displayPrice ?? ""]
    }

    @objc func state(_ call: CAPPluginCall) {
        Task { call.resolve(await Self.state()) }
    }

    @objc func buy(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [Self.legendary]).first else {
                    call.reject("The product is not in the App Store")
                    return
                }
                switch try await product.purchase() {
                case .success(.verified(let transaction)):
                    await transaction.finish()
                    call.resolve(["owned": true])
                case .success(.unverified):
                    call.reject("The purchase could not be verified")
                case .pending:
                    call.resolve(["owned": false, "pending": true])
                case .userCancelled:
                    call.resolve(["owned": await Self.owned()])
                @unknown default:
                    call.resolve(["owned": await Self.owned()])
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            try? await AppStore.sync()
            call.resolve(await Self.state())
        }
    }
}
