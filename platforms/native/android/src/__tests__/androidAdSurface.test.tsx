import {expect, it, jest} from "@jest/globals";
import {fireEvent, render, screen} from "@testing-library/react-native";
import {Text} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {AndroidAdSurface} from "../ads/AndroidAdSurface";
import type {AndroidAdController} from "../ads/androidAdController";
import {DISABLED_AD_STATE} from "../ads/adContracts";

it("retires gameplay and requires explicit task closure for ambiguous native presentation", async () => {
  const close = jest.fn(async () => {});
  const state = {...DISABLED_AD_STATE, mode: "test" as const, presenting: true, recoveryRequired: true};
  const ads: AndroidAdController = {getSnapshot: () => state, subscribe: () => () => {}, bind: async () => {}, prepare: async () => {}, start: async () => {}, atResult: async () => {}, privacyOptions: async () => {}, closeForRecovery: close, dispose: () => {}, rewardedOffered: () => false, prepareRewarded: async () => {}, showRewarded: async () => ({outcome: "unavailable" as const, nonce: null})};
  await render(<SafeAreaProvider><AndroidAdSurface ads={ads} locale="en"><Text testID="game">Game</Text></AndroidAdSurface></SafeAreaProvider>);
  expect(screen.queryByTestId("game")).toBeNull(); expect(screen.getByTestId("ad-recovery")).toBeTruthy(); expect(close).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId("ad-close-for-recovery")); expect(close).toHaveBeenCalledTimes(1);
});
