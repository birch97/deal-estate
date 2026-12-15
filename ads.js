/* Deal Estate — ads, consent and tracking permission for the iOS app.
   On the website (or anywhere the native AdMob plugin is missing) every call here does nothing, so the
   game never depends on ads. Placements are deliberately light:
     - a banner on the title screen and in the room lobby only, never over the table during play;
     - one full-screen ad at most after a finished game, at a natural break, rate limited.
   Startup order follows Google's and Apple's rules: privacy consent form (EEA/UK/Swiss and US-state players), then
   the App Tracking Transparency prompt, then the ad SDK starts and ads load. Nothing ad related runs before consent. Players can reopen their privacy choices from the title screen. */
(function () {
  'use strict';
  const CFG = (window.DE_CONFIG && window.DE_CONFIG.ads) || {};
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  let AdMob = null;
  if (native) { try { AdMob = cap.registerPlugin ? cap.registerPlugin('AdMob') : (cap.Plugins && cap.Plugins.AdMob); } catch (e) { AdMob = null; } }

  const st = {
    ready: false, canRequest: false, privacyOptions: false,
    want: 'none', bannerUp: false, bannerMade: false,
    interstitialLoaded: false, finished: 0, lastShown: 0,
  };
  const noAds = () => ls.get('de-noads') === '1';      // set by a future "Remove ads" purchase
  const on = () => !!(AdMob && CFG.enabled !== false && st.ready && st.canRequest && !noAds());
  const setPad = h => { document.documentElement.style.setProperty('--ad-h', (h | 0) + 'px'); document.body.classList.toggle('has-ad', h > 0); };

  let started = false;
  // Starts the Google Mobile Ads SDK. Called only once Google's consent check says ads may be requested,
  // as Google's consent guide and the plugin's README require: nothing ad related runs before consent.
  async function startSdk() {
    if (started) return true;
    await AdMob.initialize({
      initializeForTesting: !!CFG.testing,
      // Apple 2.5.18: ads must suit the app's age rating. Set in config.js to match App Store Connect.
      maxAdContentRating: CFG.maxAdContentRating || 'Teen',
    });
    started = true;
    try { AdMob.addListener('bannerAdSizeChanged', s => { if (st.bannerUp) setPad(s && s.height); }); } catch (e) { }
    try { AdMob.addListener('interstitialAdDismissed', () => { st.interstitialLoaded = false; preload(); }); } catch (e) { }
    try { AdMob.addListener('interstitialAdFailedToLoad', () => { st.interstitialLoaded = false; }); } catch (e) { }
    return true;
  }

  async function init() {
    if (!AdMob || CFG.enabled === false) return;
    try {
      // 1) consent (Google only shows a form where the law requires it)
      let info = null;
      try {
        info = await AdMob.requestConsentInfo();
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      } catch (e) { console.warn('consent', e); info = null; }
      st.canRequest = !!(info && info.canRequestAds);
      st.privacyOptions = !!(info && info.privacyOptionsRequirementStatus === 'REQUIRED');
      window.dispatchEvent(new Event('de-ads-ready'));   // shows the Privacy choices button even if ads can't run yet
      if (!st.canRequest) return;                        // no consent yet: no SDK, no ads, no tracking prompt
      // 2) App Tracking Transparency, asked once; ads still run (non-personalised) if the player says no
      try { const t = await AdMob.trackingAuthorizationStatus(); if (t && t.status === 'notDetermined') await AdMob.requestTrackingAuthorization(); } catch (e) { }
      // 3) only now start the ad SDK and load ads
      await startSdk();
      st.ready = true;
      preload();
      apply();
      window.dispatchEvent(new Event('de-ads-ready'));
    } catch (e) { console.warn('ads init', e); }
  }

  async function preload() {
    if (!on() || st.interstitialLoaded || !CFG.interstitial) return;
    try { await AdMob.prepareInterstitial({ adId: CFG.interstitial, isTesting: !!CFG.testing }); st.interstitialLoaded = true; } catch (e) { st.interstitialLoaded = false; }
  }

  async function apply() {
    if (!on() || !CFG.banner) { if (st.bannerUp && AdMob) { st.bannerUp = false; setPad(0); try { await AdMob.hideBanner(); } catch (e) { } } return; }
    const want = st.want === 'menu' || st.want === 'lobby';
    if (want && !st.bannerUp) {
      st.bannerUp = true;
      try {
        if (!st.bannerMade) { await AdMob.showBanner({ adId: CFG.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: !!CFG.testing }); st.bannerMade = true; }
        else await AdMob.resumeBanner();
        setPad(60);
      } catch (e) { st.bannerUp = false; setPad(0); }
    } else if (!want && st.bannerUp) {
      st.bannerUp = false; setPad(0);
      try { await AdMob.hideBanner(); } catch (e) { }
    }
  }

  window.ADS = {
    native, get enabled() { return on(); },
    get hasPrivacyOptions() { return !!(AdMob && st.privacyOptions); },
    /** Tell the ad layer which screen is up: 'menu', 'lobby' or 'game'. Safe to call on every render. */
    screen(name) { if (name === st.want) return; st.want = name; apply(); },
    /** A game just finished. */
    gameOver() { st.finished++; preload(); },
    /** A natural break (leaving the results screen). Shows a full-screen ad if one is due, then resolves. */
    async breakpoint() {
      if (!on() || !st.interstitialLoaded) return;
      const every = Math.max(1, CFG.interstitialEveryGames | 0 || 1), gap = (CFG.interstitialMinGapSec || 180) * 1000;
      if (st.finished === 0 || st.finished % every !== 0 || Date.now() - st.lastShown < gap) return;
      st.lastShown = Date.now(); st.interstitialLoaded = false;
      try { await AdMob.showInterstitial(); } catch (e) { }
    },
    /** Reopen Google's privacy choices form (required where consent applies). */
    async privacyChoices() {
      if (!AdMob) return;
      try {
        await AdMob.showPrivacyOptionsForm();
        const info = await AdMob.requestConsentInfo(); st.canRequest = !!(info && info.canRequestAds);
        if (st.canRequest && !st.ready && CFG.enabled !== false) { await startSdk(); st.ready = true; preload(); }
        apply();
      } catch (e) { console.warn(e); }
    },
    /** Apple 2.5.18: players must be able to report an inappropriate ad. Shown only when ads are switched on. */
    get reportable() { return !!(AdMob && CFG.enabled !== false); },
  };
  if (native) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); }
})();
