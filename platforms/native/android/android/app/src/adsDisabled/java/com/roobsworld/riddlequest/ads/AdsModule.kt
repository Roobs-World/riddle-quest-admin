package com.roobsworld.riddlequest.ads

import com.facebook.react.bridge.*

/** Disabled builds contain no Google Mobile Ads/UMP dependency or initialization path. */
class AdsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = NAME
  private fun state() = Arguments.createMap().apply {
    putString("mode", "disabled"); putBoolean("canRequestAds", false); putBoolean("rewardedAvailable", false); putBoolean("privacyOptionsRequired", false)
    putBoolean("presenting", false); putBoolean("recoveryRequired", false)
  }
  @ReactMethod fun addListener(name: String) {}
  @ReactMethod fun removeListeners(count: Double) {}
  @ReactMethod fun getState(promise: Promise) {promise.resolve(state())}
  @ReactMethod fun gatherConsent(promise: Promise) {promise.resolve(state())}
  @ReactMethod fun showPrivacyOptions(promise: Promise) {promise.resolve(state())}
  @ReactMethod fun setOwner(owner: String?, promise: Promise) {promise.resolve(null)}
  @ReactMethod fun preload(owner: String, promise: Promise) {promise.resolve(false)}
  @ReactMethod fun show(owner: String, promise: Promise) {promise.resolve("skipped")}
  @ReactMethod fun preloadRewarded(owner: String, promise: Promise) {promise.resolve(false)}
  @ReactMethod fun showRewarded(owner: String, promise: Promise) {
    promise.resolve(Arguments.createMap().apply {putString("outcome", "skipped"); putNull("nonce")})
  }
  @ReactMethod fun closeForRecovery(promise: Promise) {promise.resolve(null)}
  companion object {const val NAME = "RiddleQuestAds"}
}
