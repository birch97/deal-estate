# Deal Estate

A 3D online property card game for 2 to 5 players, playable in any modern browser.

- Quick Play: get matched with other players online. A countdown starts once a second player is found, and bots fill any empty seats.
- Host a game, send friends the invite link, and play together from anywhere.
- Online rooms go through MQTT relays over secure WebSockets, so players can be on any network in any country. There is no server to run. Every message is encrypted end to end with a key made from the room code, and the relay only sees an opaque topic id. Relays are set in `config.js`.
- Practice offline against bots at Easy, Medium or Hard. The bot logic lives in `engine.js` (`botMove`); Medium and Hard score positions using only what a player at the table could know.

Hosted with GitHub Pages: Settings → Pages → Branch `main` → Save.

## iOS app

The same game ships as an iOS app with ads (Capacitor 9 + Google AdMob). The website stays ad free.

```bash
npm install
npm run ios:sync   # copies the game into www/ and syncs ios/
npm run ios:open   # opens Xcode (macOS)
```

- [docs/APP-STORE-BUILD.md](docs/APP-STORE-BUILD.md): build steps and the pre-submission checklist.
- [docs/BACKEND.md](docs/BACKEND.md): relay, encryption and backend changes for launch.
