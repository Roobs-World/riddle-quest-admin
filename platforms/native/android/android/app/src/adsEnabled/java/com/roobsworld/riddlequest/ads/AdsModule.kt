package com.roobsworld.riddlequest.ads

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.facebook.react.bridge.*
import com.facebook.react.common.LifecycleState
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.android.libraries.ads.mobile.sdk.MobileAds
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAd
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdEventCallback
import com.google.android.libraries.ads.mobile.sdk.rewarded.OnUserEarnedRewardListener
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback
import com.google.android.libraries.ads.mobile.sdk.rewarded.ServerSideVerificationOptions
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import com.roobsworld.riddlequest.BuildConfig
import java.util.UUID
import java.util.concurrent.Executors

/** All mutable SDK admission and callbacks are serialized on the Android main thread. */
class AdsModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener {
  private val main = Handler(Looper.getMainLooper())
  private val initializer = Executors.newSingleThreadExecutor()
  private val consent = UserMessagingPlatform.getConsentInformation(context)
  private var owner: String? = null
  private var epoch = 0L
  private var presentationEpoch = 0L
  private var retired = false
  private var foreground = context.lifecycleState == LifecycleState.RESUMED
  private var presenting = false
  private var recoveryRequired = false
  private var closingForRecovery = false
  private var consentRequested = false
  private var consentUpdated = false
  private var gathering = false
  private var loaded: InterstitialAd? = null
  private var loadedAt = 0L
  private var loading: Promise? = null
  private var showing: Promise? = null
  private var initialized = false
  private var rewardedLoaded: RewardedAd? = null
  private var rewardedLoadedAt = 0L
  /** In-flight rewarded load and its own waiters; replaced or cleared to retire a stale load. */
  private class RewardedLoad {val waiters = mutableListOf<(RewardedAd?) -> Unit>()}
  private var rewardedLoading: RewardedLoad? = null
  private val enabled get() = BuildConfig.RQ_ADS_MODE != "disabled"
  private val rewardedConfigured get() = enabled && BuildConfig.RQ_ADS_REWARDED_UNIT_ID.isNotEmpty()

  init {context.addLifecycleEventListener(this)}
  override fun getName() = NAME
  private fun state() = Arguments.createMap().apply {
    putString("mode", BuildConfig.RQ_ADS_MODE)
    putBoolean("canRequestAds", enabled && !recoveryRequired && consentUpdated && consent.canRequestAds())
    putBoolean("rewardedAvailable", rewardedConfigured && !recoveryRequired && consentUpdated && consent.canRequestAds())
    putBoolean("privacyOptionsRequired", enabled && consentUpdated && consent.privacyOptionsRequirementStatus == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED)
    putBoolean("presenting", presenting)
    putBoolean("recoveryRequired", recoveryRequired)
  }
  private fun publish() {
    if (!retired && context.hasActiveReactInstance()) context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("RiddleQuestAdsState", state())
  }
  private fun admission(expected: String, generation: Long) = !retired && !recoveryRequired && enabled && foreground && !presenting &&
    owner == expected && epoch == generation && consentUpdated && consent.canRequestAds() && context.currentActivity?.isFinishing == false
  private fun discard() {
    loaded?.destroy(); loaded = null; loading?.resolve(false); loading = null
    rewardedLoaded?.destroy(); rewardedLoaded = null; rewardedLoading = null
  }
  /** Initializes the SDK once, off the main thread, then continues on it. */
  private fun withSdk(ready: () -> Unit, failed: () -> Unit) {
    if (initialized) {ready(); return}
    initializer.execute {
      try {
        if (!MobileAds.isInitialized) MobileAds.initialize(context, InitializationConfig.Builder(BuildConfig.RQ_ADS_APP_ID).build())
        main.post {initialized = true; ready()}
      } catch (_: Exception) {main.post {failed()}}
    }
  }
  private fun ambiguousPresentation() {recoveryRequired = true; epoch++; owner = null; discard(); publish()}
  @ReactMethod fun addListener(name: String) {}
  @ReactMethod fun removeListeners(count: Double) {}
  @ReactMethod fun getState(promise: Promise) {main.post {promise.resolve(state())}}
  @ReactMethod fun setOwner(next: String?, promise: Promise) {main.post {
    epoch++; owner = next?.takeIf {it.length in 1..128}; discard(); promise.resolve(null)
  }}

  @ReactMethod fun gatherConsent(promise: Promise) {main.post {
    consentRequested = true
    gather(promise)
  }}
  private fun gather(promise: Promise?) {
    val activity = context.currentActivity
    if (retired || recoveryRequired || !enabled || gathering || consentUpdated || !foreground || activity == null) {promise?.resolve(state()); return}
    gathering = true
    val operation = ++presentationEpoch
    var waiting = true
    val timeout = Runnable {if (waiting && !retired && operation == presentationEpoch) {waiting = false; gathering = false; promise?.resolve(state()); publish()}}
    main.postDelayed(timeout, 15000)
    val parameters = ConsentRequestParameters.Builder().build()
    try {
      consent.requestConsentInfoUpdate(activity, parameters, {
        main.post update@ {
          if (!waiting || retired || operation != presentationEpoch) return@update
          waiting = false; main.removeCallbacks(timeout); consentUpdated = true
          if (!foreground || activity.isFinishing) {consentUpdated = false; gathering = false; promise?.resolve(state()); publish(); return@update}
          presenting = true; publish()
          try {UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) {
            main.post completed@ {if (retired || operation != presentationEpoch) return@completed; gathering = false; presenting = false; promise?.resolve(state()); publish()}
          }} catch (_: Exception) {ambiguousPresentation()}
        }
      }, {
        main.post failure@ {
          if (!waiting || retired || operation != presentationEpoch) return@failure
          waiting = false; main.removeCallbacks(timeout); gathering = false
          // UMP may retain valid prior consent after an update error; still ask its actual gate.
          consentUpdated = true; promise?.resolve(state()); publish()
        }
      })
    } catch (_: Exception) {waiting = false; main.removeCallbacks(timeout); gathering = false; promise?.resolve(state()); publish()}
  }
  @ReactMethod fun showPrivacyOptions(promise: Promise) {main.post {
    val activity = context.currentActivity
    if (retired || recoveryRequired || !enabled || !foreground || presenting || activity == null || consent.privacyOptionsRequirementStatus != ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {promise.resolve(state()); return@post}
    val operation = ++presentationEpoch
    epoch++; discard(); presenting = true; publish()
    try {UserMessagingPlatform.showPrivacyOptionsForm(activity) {
      main.post completed@ {if (retired || operation != presentationEpoch) return@completed; presenting = false; promise.resolve(state()); publish()}
    }} catch (_: Exception) {ambiguousPresentation()}
  }}
  @ReactMethod fun preload(expected: String, promise: Promise) {main.post {
    val generation = epoch
    if (!admission(expected, generation) || loading != null) {promise.resolve(false); return@post}
    if (loaded != null && SystemClock.elapsedRealtime() - loadedAt < 300000) {promise.resolve(true); return@post}
    discard(); loading = promise
    val timeout = Runnable {if (loading === promise) {loading = null; promise.resolve(false)}}
    main.postDelayed(timeout, 15000)
    fun complete(ad: InterstitialAd?) {
      if (loading !== promise || !admission(expected, generation)) {ad?.destroy(); return}
      main.removeCallbacks(timeout); loading = null; loaded = ad; loadedAt = SystemClock.elapsedRealtime(); promise.resolve(ad != null)
    }
    fun load() {
      if (loading !== promise || !admission(expected, generation)) {if (loading === promise) {loading = null; promise.resolve(false)}; return}
      try {InterstitialAd.load(AdRequest.Builder(BuildConfig.RQ_ADS_UNIT_ID).build(), object : AdLoadCallback<InterstitialAd> {
        override fun onAdLoaded(ad: InterstitialAd) {main.post {complete(ad)}}
        override fun onAdFailedToLoad(adError: LoadAdError) {main.post {complete(null)}}
      })} catch (_: Exception) {complete(null)}
    }
    withSdk({load()}, {complete(null)})
  }}
  @ReactMethod fun show(expected: String, promise: Promise) {main.post {
    val ad = loaded
    val activity = context.currentActivity
    if (!admission(expected, epoch) || ad == null || activity == null || SystemClock.elapsedRealtime() - loadedAt >= 300000) {discard(); promise.resolve("skipped"); return@post}
    val operation = ++presentationEpoch
    loaded = null; showing = promise; presenting = true; publish()
    fun finish(outcome: String) {
      if (retired || operation != presentationEpoch || showing !== promise) return
      showing = null; presenting = false; ad.destroy(); publish(); promise.resolve(outcome)
    }
    ad.adEventCallback = object : InterstitialAdEventCallback {
      override fun onAdDismissedFullScreenContent() {main.post {finish("dismissed")}}
      override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) {main.post {finish("failed")}}
    }
    try {ad.show(activity)} catch (_: Exception) {
      // An invocation failure does not prove a scheduled fullscreen surface disappeared.
      ambiguousPresentation()
    }
    // No synthetic dismissal timer: a visible native surface owns its actual completion.
  }}
  /** Loads one rewarded ad for the bound owner; a loaded ad expires after five minutes. */
  @ReactMethod fun preloadRewarded(expected: String, promise: Promise) {main.post {loadRewarded(expected, epoch) {promise.resolve(it != null)}}}
  private fun loadRewarded(expected: String, generation: Long, done: (RewardedAd?) -> Unit) {
    if (!rewardedConfigured || !admission(expected, generation)) {done(null); return}
    val existing = rewardedLoaded
    if (existing != null && SystemClock.elapsedRealtime() - rewardedLoadedAt < 300000) {done(existing); return}
    // A player tap during a preload waits for that same load instead of failing.
    rewardedLoading?.let {it.waiters.add(done); return}
    rewardedLoaded?.destroy(); rewardedLoaded = null
    val marker = RewardedLoad()
    rewardedLoading = marker
    marker.waiters.add(done)
    var settled = false
    fun complete(ad: RewardedAd?) {
      if (settled) {ad?.destroy(); return}
      settled = true
      val waiters = marker.waiters.toList(); marker.waiters.clear()
      if (rewardedLoading !== marker || !admission(expected, generation)) {
        ad?.destroy(); if (rewardedLoading === marker) rewardedLoading = null
        waiters.forEach {it(null)}; return
      }
      rewardedLoading = null; rewardedLoaded = ad; rewardedLoadedAt = SystemClock.elapsedRealtime()
      waiters.forEach {it(ad)}
    }
    main.postDelayed({complete(null)}, 15000)
    withSdk({
      try {RewardedAd.load(AdRequest.Builder(BuildConfig.RQ_ADS_REWARDED_UNIT_ID).build(), object : AdLoadCallback<RewardedAd> {
        override fun onAdLoaded(ad: RewardedAd) {main.post {complete(ad)}}
        override fun onAdFailedToLoad(adError: LoadAdError) {main.post {complete(null)}}
      })} catch (_: Exception) {complete(null)}
    }, {complete(null)})
  }
  /**
   * Shows a player-requested rewarded ad. Only a SecureRandom nonce is sent to Google as
   * server-side-verification custom data; the game grants nothing until the server receives
   * Google's signed callback for that nonce.
   */
  @ReactMethod fun showRewarded(expected: String, promise: Promise) {main.post {
    val generation = epoch
    fun result(outcome: String, nonce: String? = null) = Arguments.createMap().apply {
      putString("outcome", outcome); if (nonce == null) putNull("nonce") else putString("nonce", nonce)
    }
    loadRewarded(expected, generation) load@ {ad ->
      val activity = context.currentActivity
      if (ad == null || activity == null || !admission(expected, generation)) {promise.resolve(result("skipped")); return@load}
      val nonce = "rv-" + UUID.randomUUID().toString()
      val operation = ++presentationEpoch
      var earned = false
      rewardedLoaded = null; showing = promise; presenting = true; publish()
      fun finish(outcome: String) {
        if (retired || operation != presentationEpoch || showing !== promise) return
        showing = null; presenting = false; ad.destroy(); publish()
        promise.resolve(if (outcome == "dismissed" && earned) result("earned", nonce) else result(outcome))
      }
      try {
        ad.setServerSideVerificationOptions(ServerSideVerificationOptions("", nonce))
        ad.adEventCallback = object : RewardedAdEventCallback {
          override fun onAdDismissedFullScreenContent() {main.post {finish("dismissed")}}
          override fun onAdFailedToShowFullScreenContent(fullScreenContentError: FullScreenContentError) {main.post {finish("failed")}}
        }
        ad.show(activity, OnUserEarnedRewardListener {main.post {if (operation == presentationEpoch) earned = true}})
      } catch (_: Exception) {
        // As with interstitials, a failed invocation may still have scheduled a fullscreen surface.
        ambiguousPresentation()
      }
    }
  }}
  override fun onHostResume() {main.post {foreground = true; if (consentRequested && !consentUpdated) gather(null)}}
  override fun onHostPause() {main.post {foreground = false; epoch++; discard()}}
  @ReactMethod fun closeForRecovery(promise: Promise) {main.post {
    val activity = context.currentActivity
    if (!recoveryRequired || activity == null) {promise.resolve(null); return@post}
    closingForRecovery = true
    // Explicit user action removes the Android task, including any native ad activity.
    // It never deletes storage, signs out, or fabricates a provider dismissal callback.
    activity.finishAndRemoveTask()
    promise.resolve(null)
  }}
  override fun onHostDestroy() {main.post {
    foreground = false; epoch++; presentationEpoch++; gathering = false; consentUpdated = false; owner = null; discard()
    if (closingForRecovery) {
      closingForRecovery = false; recoveryRequired = false; presenting = false; gathering = false
      showing?.resolve("failed"); showing = null; publish()
    } else if (presenting) {recoveryRequired = true; publish()}
  }}
  override fun invalidate() {
    context.removeLifecycleEventListener(this)
    main.post {retired = true; epoch++; presentationEpoch++; owner = null; discard(); initializer.shutdown()}
    super.invalidate()
  }
  companion object {const val NAME = "RiddleQuestAds"}
}
