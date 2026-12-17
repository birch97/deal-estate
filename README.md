# Deal Estate

A 3D online property card game for 2 to 5 players, playable in any modern browser.

- Quick Play: get matched with other players online. A countdown starts once a second player is found, and bots fill any empty seats.
- Host a game, text friends the room code, and play together from anywhere.
- Online rooms, Quick Play and friends run on the game's own Cloudflare server (`server/`, Workers + Durable Objects). Room traffic is encrypted end to end with a key made from the room code, so the server only sees an opaque id.
- Friends: sign in with Apple in the profile panel (Friends tab), add friends by code or from a room, see who's online and invite them to your table in one tap.
- Practice offline against bots at Easy, Medium or Hard. The bot logic lives in `engine.js` (`botMove`); Medium and Hard score positions using only what a player at the table could know.

Hosted with GitHub Pages: Settings → Pages → Branch `main` → Save.

## iOS app

The same game ships as an iOS app (Capacitor 9). Version 1.0 has no ads; the ad code can be switched back on later (see the build doc).

```bash
npm install
npm run ios:sync   # copies the game into www/ and syncs ios/
npm run ios:open   # opens Xcode (macOS)
```

- [docs/APP-STORE-BUILD.md](docs/APP-STORE-BUILD.md): build steps and the pre-submission checklist.
- [docs/BACKEND.md](docs/BACKEND.md): the online server, privacy, deploying.
