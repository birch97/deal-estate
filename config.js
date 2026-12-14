/* Deal Estate — launch settings. Change these before an App Store build; nothing else needs editing.
   Loaded first by index.html, in both the website and the iOS app. */
window.DE_CONFIG = {
  // Public web address of the game. Invite links shared from the iOS app point here,
  // so friends without the app can still join from Safari.
  publicUrl: 'https://birch97.github.io/deal-estate/',
  privacyUrl: 'https://birch97.github.io/deal-estate/privacy.html',
  supportUrl: 'https://birch97.github.io/deal-estate/support.html',

  // Room relays (MQTT over secure WebSockets). The two public test brokers work for friends-and-family play,
  // but their operators offer no uptime promise. Before launch, put your own broker first
  // (see docs/BACKEND.md), e.g. 'wss://<your-id>.emqxsl.com:8084/mqtt'. Every player must use the same list.
  relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'],
  // Credentials for your own broker, if it requires them (leave empty for the public test brokers).
  relayUser: '',
  relayPass: '',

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
  },
};
