import UIKit
import Capacitor
import StoreKit

/// Hosts the game and gives it the shop below.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShopPlugin())
    }
}

/// Two things to buy, each once: the Legendary spells and the Builder spells. Apple holds the record, checks it and restores it.
@objc(ShopPlugin)
public class ShopPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShopPlugin"
    public let jsName = "Shop"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private static let items = ["legendary", "elementals", "builder"]
    private static func productID(_ item: String) -> String { "com.mobilemakes.christiansworldofmagic." + item }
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

    private static func owned() async -> [String: Bool] {
        var ids = Set<String>()
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.revocationDate == nil { ids.insert(transaction.productID) }
        }
        return Dictionary(uniqueKeysWithValues: items.map { ($0, ids.contains(productID($0))) })
    }

    private static func state() async -> [String: Any] {
        let products = (try? await Product.products(for: items.map(productID))) ?? []
        var prices: [String: String] = [:]
        for item in items {
            if let product = products.first(where: { $0.id == productID(item) }) { prices[item] = product.displayPrice }
        }
        return ["owned": await owned(), "prices": prices]
    }

    @objc func state(_ call: CAPPluginCall) {
        Task { call.resolve(await Self.state()) }
    }

    @objc func buy(_ call: CAPPluginCall) {
        guard let item = call.getString("item"), Self.items.contains(item) else {
            call.reject("Unknown item")
            return
        }
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [Self.productID(item)]).first else {
                    call.reject("The product is not in the App Store")
                    return
                }
                switch try await product.purchase() {
                case .success(.verified(let transaction)):
                    await transaction.finish()
                    call.resolve(["owned": [item: true]])
                case .success(.unverified):
                    call.reject("The purchase could not be verified")
                case .pending:
                    call.resolve(["owned": await Self.owned(), "pending": true])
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
