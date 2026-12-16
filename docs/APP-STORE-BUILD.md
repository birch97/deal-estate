# Building and shipping the iOS app

The iOS app is the same game wrapped with [Capacitor](https://capacitorjs.com) 9. The website (GitHub Pages) keeps serving the files from the repo root, ad free. The app copies those files into `www/` and bundles them, so it starts offline and makes no requests to CDNs or font servers.

## What you need

- A Mac with Xcode 26 or later (App Store uploads require the iOS 26 SDK from April 2026).
- Node.js 24 or later (`node -v`).
- An Apple Developer Program membership ($99/year).
- A Google AdMob account, with an iOS app and two ad units (Banner, Interstitial).

## First build

```bash
npm install
npm run ios:sync     # brand check, copies the game into www/, syncs the iOS project
npm run ios:open     # opens Xcode
```

In Xcode, select the **App** target, then **Signing & Capabilities**: pick your team. Change the bundle id `com.dealestate.game` if you want your own (it must match the app you create in App Store Connect). Run on a device to test. Swift Package Manager fetches the Google Mobile Ads SDK on first build.

## Before you submit (checklist)

1. **Turn ads on and use real ad ids.** Ads ship switched off. In `config.js` set `ads.enabled` to `true` and `ads.testing` to `false` and put your AdMob app id and ad unit ids in `ads.appId`, `ads.banner` and `ads.interstitial`. Put the same app id in `ios/App/App/Info.plist` under `GADApplicationIdentifier`. The ids committed now are Google's public test ids.
2. **Consent message.** In AdMob → Privacy & messaging, create a GDPR message (for EEA, UK and Switzerland players) and an IDFA explainer message, and publish them. The app already asks for consent first, then shows Apple's tracking prompt, then loads ads.
3. **Sign in with Apple.** The app target already has the capability (`App/App.entitlements`). With automatic signing, Xcode turns it on for the App ID; if not, enable "Sign in with Apple" on the `com.dealestate.game` identifier in Certificates, Identifiers & Profiles. The game server must be deployed (see `BACKEND.md`).
4. **Declared Age Range.** The app target has the capability (`App/App.entitlements`, `com.apple.developer.declared-age-range`). With automatic signing Xcode adds it to the App ID; if not, enable "Declared Age Range" on the identifier. Where Apple says age checks apply (Texas, Utah, Louisiana and others), the app asks for the player's age range once at launch, and players under 18 get no chat with other players and no friends (`ios/App/App/AgeRange.swift`, `app.js` → `AGE`). Test it with the age assurance sandbox (Settings → Developer on the device).
5. **Support email.** `config.js` → `contact.email` fills the support, privacy and terms pages, and player and ad reports are emailed there. Answer reports within 24 hours, as the terms promise (guideline 1.2). Your name is not shown in the app; Apple shows the seller name on the App Store page.
6. **app-ads.txt.** AdMob checks `https://<your developer website domain>/app-ads.txt`. It must sit at the root of the domain you enter as the app's Marketing URL. A project page like `birch97.github.io/deal-estate/` doesn't count; use a custom domain or a `birch97.github.io` user-site repo. The line to put in it is shown in AdMob → Apps → app-ads.txt.
7. **App Store Connect answers.** App Privacy: Tracking Yes; Identifiers → User ID (app functionality, linked to the user, not used for tracking) and Device ID (third-party advertising, analytics, used for tracking); User content → Other user content (player name, app functionality, linked to the user); Location → Coarse location; Usage data → Product interaction, Advertising data; Diagnostics → Crash, Performance, Other diagnostic data (from Google's data disclosure page). Age rating: Messaging and chat Yes, Advertising Yes, Social media No, Simulated gambling None, then Override to Higher Age Rating → 13+ (matches the privacy policy and terms). If you pick another rating, change `ads.maxAdContentRating` to match. Declare your EU trader status. Export compliance: No (already set in `Info.plist`).
8. **Version.** Bump `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` in Xcode for every upload.
9. **Archive.** Xcode → Product → Archive → Distribute App → App Store Connect.

## What's already set up

| Requirement | Where |
|---|---|
| App icon 1024×1024, no transparency | `assets/icon-1024.png`, `ios/App/App/Assets.xcassets/AppIcon.appiconset` |
| Launch screen in game colours | `Splash.imageset`, `LaunchScreen.storyboard` |
| Privacy manifest | `ios/App/App/PrivacyInfo.xcprivacy` (Google's SDKs add their own) |
| Tracking prompt text | `NSUserTrackingUsageDescription` in `Info.plist` |
| SKAdNetwork ids for AdMob | `SKAdNetworkItems` in `Info.plist` (refresh from Google's list occasionally) |
| Export compliance | `ITSAppUsesNonExemptEncryption = false` (standard HTTPS and Web Crypto only) |
| Consent, then ATT, then the ad SDK starts and ads load | `ads.js` |
| "Privacy choices" for consent regions | Help & privacy, shown only when Google says it's required |
| Ads never during play | banner on title and lobby only; one interstitial at most after a finished game, 3 minutes apart |
| Offline start, no CDN | `vendor/` (three.js, mqtt.js, fonts) |
| Notch and home-bar safe areas, no zoom | `index.html` viewport and CSS |
| Native share sheet for invites, pointing at the public site | `app.js` (`publicUrl` in `config.js`) |
| Player-name and chat filter, block or report any player from chat, host can remove any player in the lobby (guideline 1.2) | `app.js` |
| Terms of use with zero tolerance for abuse, agreed once before the first online room | `terms.html`, `app.js` |
| "Help & privacy" (title screen and game menu) holds support, privacy policy, terms, Privacy choices and "Report an ad" (guideline 2.5.18) | `app.js`, `index.html` |
| Ad SDK starts only after consent; ad content capped at the age rating | `ads.js`, `config.js` → `ads.maxAdContentRating` |
| Font licenses shipped with the fonts | `vendor/fonts/OFL-*.txt` |
| Trademark guard: build fails on third-party game names | `scripts/check-brand.mjs` |

## Regenerating the icon

Edit `assets/icon.svg`, render a 1024×1024 PNG without transparency, and copy it to `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, `assets/icon-1024.png`, `icon-192.png` and `icon-180.png`.
