import {useSyncExternalStore, type ReactNode} from "react";
import {View} from "react-native";
import {ActionButton, Notice, Screen} from "../components/Primitives";
import type {YouTubeLocale} from "../../../../../src/gameplay/local/types";
import {DISABLED_AD_STATE} from "./adContracts";
import type {AndroidAdController} from "./androidAdController";
import {adRecoveryCopy, privacyOptionsLabel} from "./adCopy";
const subscribeDisabled = () => () => {};
const getDisabled = () => DISABLED_AD_STATE;

export function AndroidAdSurface({ads, locale, children}: {ads: AndroidAdController | null; locale: YouTubeLocale; children: ReactNode}) {
  const state = useSyncExternalStore(ads?.subscribe ?? subscribeDisabled, ads?.getSnapshot ?? getDisabled);
  if (state.recoveryRequired) return <Screen centered testID="ad-recovery">
    <Notice error>{adRecoveryCopy[locale].message}</Notice>
    <ActionButton label={adRecoveryCopy[locale].close} onPress={() => {void ads?.closeForRecovery();}} testID="ad-close-for-recovery" />
  </Screen>;
  return <View style={{flex: 1}}>
    <View style={{flex: 1}} pointerEvents={state.presenting ? "none" : "auto"} accessibilityElementsHidden={state.presenting} importantForAccessibility={state.presenting ? "no-hide-descendants" : "auto"}>{children}</View>
    {state.privacyOptionsRequired && <ActionButton label={privacyOptionsLabel[locale]} disabled={state.presenting} onPress={() => {void ads?.privacyOptions();}} testID="ad-privacy-options" />}
  </View>;
}
