# Deal Estate

Three card games at one 3D table for 2 to 5 players, playable in any modern browser: **Deal Estate** (the property game,
106 cards), **Last Call** (a color-matching game) and **Briscola** (the Italian trick game, 2 to 4 players). Same rooms,
bots, characters and Locker for all three.

- Quick Play: get matched with other players online. A countdown starts once a second player is found, and bots fill any empty seats.
- Host a game, text friends the room code, and play together from anywhere.
- Online rooms, Quick Play and friends run on the game's own Cloudflare server (`server/`, Workers + Durable Objects). Room traffic is encrypted end to end with a key made from the room code, so the server only sees an opaque id.
- Friends: sign in with Apple in the profile panel (Friends tab), add friends by code or from a room, see who's online and invite them to your table in one tap.
- Practice offline against bots at Easy, Medium or Hard. The bot logic lives in `engine.js` (`botMove`); Medium and Hard score positions using only what a player at the table could know.

Hosted with GitHub Pages: Settings → Pages → Branch `main` → Save.

## Code

- `engine.js`: the card list, seats, dice roll and Deal Estate's rules and bots. `games.js`: the other two games.
- `art.js`, `faces.js`: the cards, all drawn in code. Each game has its own fronts and default back; the Locker's one "House Deck" choice shows as the deck of the game being played (`CARDBACKS.keyFor`). `scene.js`, `app.js`: the 3D table and the screens.
- `npm test`: rules, whole bot games, stats and catalog checks.
- `npm run build:artifact`: the claude.ai version in `www-artifact/`. It uses the page's own rooms, so it has no accounts or friends.

**Playing with version 1.0 of the iOS app.** It knows only Deal Estate, with a slightly different deck and five characters.
When someone on it joins a room, or a game was saved by it, the game uses that deck (`DE.useDeck` in `engine.js`). A room
won't start Last Call or Briscola with them. Never change the number of an existing card in `engine.js`: both versions share them.

## iOS app

The same game ships as an iOS app (Capacitor 9). Version 1.0 has no ads; the ad code can be switched back on later (see the build doc).

```bash
npm install
npm run ios:sync   # copies the game into www/ and syncs ios/
npm run ios:open   # opens Xcode (macOS)
```

- [docs/APP-STORE-BUILD.md](docs/APP-STORE-BUILD.md): build steps and the pre-submission checklist.
- [docs/BACKEND.md](docs/BACKEND.md): the online server, privacy, deploying.
