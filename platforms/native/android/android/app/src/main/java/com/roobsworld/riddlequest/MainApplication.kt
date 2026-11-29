package com.roobsworld.riddlequest

import android.app.Application
import android.content.res.Configuration
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory
import com.roobsworld.riddlequest.notifications.NotificationPackage
import com.roobsworld.riddlequest.notifications.AndroidNotifications
import com.roobsworld.riddlequest.auth.GoogleCredentialsPackage
import com.roobsworld.riddlequest.avatar.AvatarPickerPackage
import com.roobsworld.riddlequest.billing.PlayBillingPackage
import com.roobsworld.riddlequest.integrity.PlayIntegrityPackage
import com.roobsworld.riddlequest.installreferrer.InstallReferrerPackage
import com.roobsworld.riddlequest.analytics.AnalyticsPackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(GoogleCredentialsPackage())
          add(AvatarPickerPackage())
          add(PlayBillingPackage())
          add(NotificationPackage())
          add(PlayIntegrityPackage())
          add(InstallReferrerPackage())
          add(AnalyticsPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    AndroidNotifications.restore(this)
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }
}
