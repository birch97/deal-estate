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
3. **Own relay** (strongly recommended, see `BACKEND.md`). Put its address first in `config.js` → `relays`.
4. **Support email.** Add one to `support.html` (there's a TODO comment), and make sure `privacy.html` and `support.html` are live on GitHub Pages.
5. **app-ads.txt.** AdMob checks `https://<your developer website domain>/app-ads.txt`. It must sit at the root of the domain you enter as the app's Marketing URL. A project page like `birch97.github.io/deal-estate/` doesn't count; use a custom domain or a `birch97.github.io` user-site repo. The line to put in it is shown in AdMob → Apps → app-ads.txt.
6. **Version.** Bump `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` in Xcode for every upload.
7. **Archive.** Xcode → Product → Archive → Distribute App → App Store Connect.

## What's already set up

| Requirement | Where |
|---|---|
| App icon 1024×1024, no transparency | `assets/icon-1024.png`, `ios/App/App/Assets.xcassets/AppIcon.appiconset` |
| Launch screen in game colours | `Splash.imageset`, `LaunchScreen.storyboard` |
| Privacy manifest | `ios/App/App/PrivacyInfo.xcprivacy` (Google's SDKs add their own) |
| Tracking prompt text | `NSUserTrackingUsageDescription` in `Info.plist` |
| SKAdNetwork ids for AdMob | `SKAdNetworkItems` in `Info.plist` (refresh from Google's list occasionally) |
| Export compliance | `ITSAppUsesNonExemptEncryption = false` (standard HTTPS and Web Crypto only) |
| Consent, then ATT, then ads | `ads.js` |
| "Privacy choices" button for consent regions | title screen, shown only when Google says it's required |
| Ads never during play | banner on title and lobby only; one interstitial at most after a finished game, 3 minutes apart |
| Offline start, no CDN | `vendor/` (three.js, mqtt.js, fonts) |
| Notch and home-bar safe areas, no zoom | `index.html` viewport and CSS |
| Native share sheet for invites, pointing at the public site | `app.js` (`publicUrl` in `config.js`) |
| Player-name and chat filter, mute any player in chat, host can remove any player (guideline 1.2) | `app.js` |
| Trademark guard: build fails on third-party game names | `scripts/check-brand.mjs` |

## Regenerating the icon

Edit `assets/icon.svg`, render a 1024×1024 PNG without transparency, and copy it to `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`, `assets/icon-1024.png`, `icon-192.png` and `icon-180.png`.
