# Backend changes for the App Store launch

The game has no server of its own. Online rooms pass messages through MQTT relays over secure WebSockets. Here is what changed for launch and what's left.

## Done in this release

- **End-to-end encryption and hidden room codes.** The room code is stretched with PBKDF2 (150,000 rounds) into an AES-GCM key and an opaque topic id. Every message is encrypted on the device. Someone listening to every topic on a relay now sees only random ids and ciphertext, and can't read names or moves, find a room's code, or inject fake moves (tampered messages are dropped). Rooms are on protocol `dealestate/v3`, so old copies of the site can't join new rooms. Reload to update.
- **Relay settings in one place.** `config.js` → `relays`, `relayUser`, `relayPass`.
- **No third-party requests at start-up.** three.js, mqtt.js and the fonts are bundled.
- **Privacy policy and support pages** at `privacy.html` and `support.html`, linked from the title screen.

## Do before launch: run your own relay

The two relays in use today (broker.emqx.io and broker.hivemq.com) are free public test brokers. They have no uptime promise, can rate-limit or block heavy use without notice, and their terms are aimed at testing. A store app needs a relay you control.

Easiest options (both have free tiers that cover a small launch):

1. **EMQX Cloud Serverless.** Create a deployment, note the WebSocket TLS address (`wss://<id>.<region>.emqxsl.com:8084/mqtt`), add one username/password under Authentication, and add an ACL rule that allows publish and subscribe only on `dealestate/v3/#`.
2. **HiveMQ Cloud Serverless.** Same idea: address `wss://<id>.s1.eu.hivemq.cloud:8884/mqtt`, add a credential, restrict it to `dealestate/v3/#`.

Then in `config.js`:

```js
relays: ['wss://<your-broker>:8084/mqtt', 'wss://broker.emqx.io:8084/mqtt'],  // yours first, a public one as backup
relayUser: 'dealestate-app',
relayPass: '<the password you created>',
```

The username and password ship inside the app, so treat them as a "this is our app" key, not a secret. The ACL keeps that key limited to game topics. Also set a maximum message size of 64 KB and a per-client rate limit in the broker console. Every player has to use the same relay list, so update the website and the app together.

## Quick Play matchmaking

`matchmaker.js` finds Quick Play games. `app.js` only calls `MATCH.search(room, profile, { onUpdate, onMatch })` and `cancel()`, so the backend can change without touching the game.

How it plays (settings in `config.js` → `quickPlay`):

- A lone player keeps searching until a second human is found. There is no "play with bots now" option.
- Once two humans are matched, a countdown runs (`countdownSec`, 12 by default). Each new human who joins restarts it.
- When it ends, or the table (`tableSize`, 4 by default) is full of humans, the group moves to a fresh room and the host fills empty seats with `botLevel` bots. Bots are labeled as bots everywhere.
- A player who leaves a running game is replaced by a bot for the rest of it. A player who drops is played by a bot after `dropTakeoverSec` and gets their seat back if they return.

**Today (free, no server):** every searcher joins one shared, encrypted lobby room on the MQTT relays (`de-quickplay-v1`). The oldest searcher in each group of up to `tableSize` is the leader: it runs the countdown, picks the room code and hosts the game. Everyone runs the same sort, so no server is needed. It is fine for a small player base; with many searchers at once it gets chatty and can briefly disagree about groups.

**Next: Cloudflare Workers + one Durable Object.** One `Matchmaker` Durable Object holds the queue and the countdown, so there is a single source of truth:

1. Client opens `wss://<worker>/match` and sends `{ t: 'search', pid, name, hue, av }`.
2. Server replies `{ t: 'state', phase: 'search' | 'count', players, endsInMs }` whenever the group changes, and `{ t: 'match', code, host, ids }` when the countdown ends.
3. Closing the socket cancels the search.

Only `matchmaker.js` changes: add a `worker` backend that speaks this protocol and set `matchmakerUrl` in `config.js`. Game rooms can stay on the relays, or move to a second Durable Object per room behind the same `net-relay.js` interface.

## Later (not needed for a first launch)

- **Remove-ads purchase.** `ads.js` already skips all ads when `localStorage['de-noads'] === '1'`. Wiring a StoreKit purchase (for example with RevenueCat's Capacitor plugin) only needs to set that flag and restore it. Needs a "Restore purchases" button for review.
- **Universal links** so invite links open the app when it's installed. Needs an `apple-app-site-association` file on your own domain and the Associated Domains capability.
- **Face scan avatars.** Camera use needs `NSCameraUsageDescription`, a privacy-policy section on face data, and processing on the device only. Apple reviews face data closely.
- **Hosting migration.** If the game outgrows public brokers entirely, a small WebSocket relay (Cloudflare Durable Objects or a $5 VPS) can replace MQTT behind the same `net-relay.js` interface.
