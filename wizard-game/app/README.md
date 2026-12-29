# The iPhone app

The web game packed into a [Capacitor](https://capacitorjs.com) app. `pack.mjs` copies the game into `www/` and puts the 3D engine and the font inside, so it plays with no internet. The game itself is not changed.

Every push to `main` builds the app on one of GitHub's Macs, opens it in an iPhone simulator and keeps pictures and an unsigned copy of the app (**Actions**, **iPhone app**, then **Artifacts**). No Mac of your own is needed.

## Sending it to TestFlight

Once, in a browser:

1. Join the [Apple Developer Program](https://developer.apple.com/programs/).
2. Under **Identifiers** on Apple's developer site, register the app ID `com.mobilemakes.christiansworldofmagic`. In [App Store Connect](https://appstoreconnect.apple.com), add a new iOS app that uses it.
3. In App Store Connect, open **Users and Access**, **Integrations**, and make a team key with the **Admin** role. Download the key file; Apple allows that only once.
4. In this repository, open **Settings**, **Environments**, make one called `testflight`, and add four secrets: `APPLE_KEY` (the whole text of the key file), `APPLE_KEY_ID`, `APPLE_ISSUER_ID` and `APPLE_TEAM_ID`. Never put these in a file in the repository.

Then, for each version: **Actions**, **iPhone app**, **Run workflow**, tick **Send to TestFlight**. The build shows up in TestFlight after Apple has processed it.

## Updating the game without a new build

An app that is already installed can fetch a newer game from the website. The title screen shows a banner; one tap downloads the files that changed, checks each one and restarts the game. If the new game does not start, the app goes back to the last one that worked.

1. Raise the number in `../news.json` and `RELEASE` in `../js/news.js`, and write the banner's title and line in `news.json`.
2. Run `npm run release` last, after every other change. It writes `../update/`.
3. Push. The website and the app's update go live together.

This covers anything in `js/`, `assets/` and `index.html`, such as fixes, spells and new places. Changes under `ios/` or to the plugins need a new build: raise `needs` in `news.json` to that app version and put the App Store link in `store`, and older apps are sent there instead. Apple allows downloads like this as long as the game stays the game that was reviewed; anything sold must still go through In-App Purchase.

## If a build fails

Open the build on GitHub's **Actions** page. "The job was not acquired by Runner" means no Mac was free: press **Re-run jobs**. Anything else is a fault in the app or the build, and the red step shows which.

## Selling Legendary and Builder

The Legendary spells and the Builder spells are locked in the app until each is bought. `ios/App/App/Shop.swift` talks to Apple and `../js/shop.js` shows the shop. On the website both are free.

In App Store Connect:

1. Under **Business**, accept the Paid Apps agreement and fill in the bank and tax forms.
2. In the app, open **In-App Purchases** and add two **Non-Consumable** items, with these product IDs. Give each a name, a price and a picture. The app shows the prices Apple gives it.
   - `com.mobilemakes.christiansworldofmagic.legendary` ($2.99)
   - `com.mobilemakes.christiansworldofmagic.builder` ($1.99)

Until an item exists, the button in the app says "Not on sale yet". Purchases made in TestFlight are not charged.

## On a Mac

`npm ci && npm run sync && npx cap open ios` (Node 24 and Xcode 27).
