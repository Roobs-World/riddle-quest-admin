import {type YouTubeLocale} from "../../../../src/gameplay/local/types";
import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {StatusBar} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {AndroidApp} from "./AndroidApp";
import {createAndroidSdkPort} from "./androidSdkPort";
import {getPlayBilling} from "./billing/playBilling";
import {androidContentSource} from "./content";
import {createHostedFirebaseClient} from "./hosted/firebaseClient";
import {createAndroidHostServices} from "./hosted/hostedServices";
import {createAndroidPendingPlayStorage} from "./hosted/pendingPlayStorage";
import {hostedConfig} from "./hosted/hostedConfig";
import {initializeAndroidAnalytics, setAndroidAnalyticsLocale} from "./analytics/androidAnalytics";
import {configureAnalyticsContext, trackEvent} from "../../../../src/observability/analytics/eventsRuntime";
import {AppState} from "react-native";
import {getNativeAds} from "./ads/nativeAds";
import {createAndroidAdController} from "./ads/androidAdController";
import {createPresentationGate} from "./ads/presentationGate";
import {AndroidAdSurface} from "./ads/AndroidAdSurface";
/** Root component registered with React Native. */
export function App() {
  useEffect(() => {
    const cleanup = configureAnalyticsContext({platform: "android", screen_class: "RiddleQuestAndroid"});
    void initializeAndroidAnalytics(hostedConfig);
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener("change", next => {
      if (next !== previous) trackEvent("app_lifecycle", {state: next});
      previous = next;
    });
    return () => {subscription.remove(); cleanup();};
  }, []);
  /** Device-bound host port created once for the app lifetime. */
  const presentation = useMemo(createPresentationGate, []);
  const sdk = useMemo(() => createAndroidSdkPort({presentation}), [presentation]);
  /** Hosted Firebase client created once for the app lifetime. */
  const hosted = useMemo(() => createHostedFirebaseClient(hostedConfig), []);
  const [locale, setLocale] = useState<YouTubeLocale>("en");
  const authEpochRef = useRef(0);
  const [authEpoch, setAuthEpoch] = useState(0);
  const ads = useMemo(() => {
    const native = getNativeAds();
    return native ? createAndroidAdController({native, currentUid: () => hosted.currentUser()?.uid ?? null,
      loadUserDocument: uid => hosted.loadUserDocument(uid), foreground: () => AppState.currentState === "active", onPresentation: presentation.set}) : null;
  }, [hosted, presentation]);
  useLayoutEffect(() => hosted.onUserChanged(() => {
    ++authEpochRef.current;
    void ads?.bind(null);
    setAuthEpoch(authEpochRef.current);
  }), [hosted, ads]);
  const isCurrentAccount = useCallback(() => authEpochRef.current === authEpoch, [authEpoch]);
  useEffect(() => {void ads?.start(); return () => ads?.dispose();}, [ads]);
  /** Device locale once resolved; host-level copy reads it lazily. */
  const localeRef = useRef<YouTubeLocale>("en");
  /** Shared hosted play services bound to that client. */
  const hostedServices = useMemo(() => createAndroidHostServices(hosted, () => localeRef.current), [hosted]);
  /** Provisional Play journal persisted on the device. */
  const journal = useMemo(() => createAndroidPendingPlayStorage(), []);
  /** Google Play Billing native module, when the build includes it. */
  const billing = useMemo(() => getPlayBilling(), []);
  /** Records the resolved locale for the services. */
  const onLocaleResolved = useCallback((locale: YouTubeLocale) => {
    localeRef.current = locale;
    setLocale(locale);
    setAndroidAnalyticsLocale(locale);
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <AndroidAdSurface ads={ads} locale={locale}>
        <AndroidApp sdk={sdk} contentSource={androidContentSource} client={hosted} services={hostedServices} onLocaleResolved={onLocaleResolved} journal={journal} billing={billing} ads={ads} authEpoch={authEpoch} isCurrentAccount={isCurrentAccount} />
      </AndroidAdSurface>
    </SafeAreaProvider>
  );
}
