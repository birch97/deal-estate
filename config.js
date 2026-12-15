/* Deal Estate — launch settings. Change these before an App Store build; nothing else needs editing.
   Loaded first by index.html, in both the website and the iOS app. */
window.DE_CONFIG = {
  // Public web address of the game. Invite links shared from the iOS app point here,
  // so friends without the app can still join from Safari.
  publicUrl: 'https://birch97.github.io/deal-estate/',
  privacyUrl: 'https://birch97.github.io/deal-estate/privacy.html',
  supportUrl: 'https://birch97.github.io/deal-estate/support.html',
  termsUrl: 'https://birch97.github.io/deal-estate/terms.html',

  // Who runs the game, shown in the privacy policy, terms and support page, and where player and ad reports go.
  // REQUIRED before an App Store submission (Apple guideline 1.2 needs published contact information and a way
  // to report abuse). Until `email` is set, the Report buttons open the support page instead of an email.
  contact: {
    developer: 'Alexander Dascenzo',   // your full name, or your company's legal name, e.g. 'Alex Example'
    email: 'dealestateonline@gmail.com',       // a support inbox you check daily, e.g. 'dealestate.support@gmail.com'
    country: 'the United States',     // where you are based, e.g. 'United States' (shown in the privacy policy)
  },

  // Room relays (MQTT over secure WebSockets). The two public test brokers work for friends-and-family play,
  // but their operators offer no uptime promise. Before launch, put your own broker first
  // (see docs/BACKEND.md), e.g. 'wss://<your-id>.emqxsl.com:8084/mqtt'. Every player must use the same list.
  relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'],
  // Credentials for your own broker, if it requires them (leave empty for the public test brokers).
  relayUser: '',
  relayPass: '',

  // Quick Play matchmaking. A lone player keeps searching until a second human is found. Then a countdown runs,
  // restarting each time another human joins, and when it ends the host fills the empty seats with bots.
  quickPlay: {
    countdownSec: 12,      // 5 to 15
    tableSize: 4,          // seats per Quick Play game (2 to 5); a full table of humans starts right away
    botLevel: 'medium',    // bots that fill empty seats and take over for players who leave
    dropTakeoverSec: 10,   // a player who loses connection mid-game is played by a bot after this long (they can come back)
  },

  // Ads (iOS app only; the website never shows ads). Off for now: see `enabled` below. The ids are Google's official TEST ids,
  // which always serve test ads. Replace them with your real AdMob ids before submitting,
  // and set the same app id as GADApplicationIdentifier in ios/App/App/Info.plist.
  ads: {
    // MASTER SWITCH. false = no ads of any kind (not even test ads), and no consent or tracking prompts.
    // Flip to true when you're ready to launch with ads.
    enabled: false,
    testing: true,                                         // set to false for the App Store build
    appId: 'ca-app-pub-3940256099942544~1458002511',
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    interstitialEveryGames: 1,                              // show at most one after every N finished games
    interstitialMinGapSec: 180,                             // and never more often than this
    // Highest ad content rating allowed (Apple 2.5.18: ads must suit the app's age rating).
    // Match it to the age rating you pick in App Store Connect: 4+ 'General', 9+ 'ParentalGuidance', 13+ 'Teen'.
    maxAdContentRating: 'Teen',
  },
};
