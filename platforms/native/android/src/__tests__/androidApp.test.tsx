import {beforeEach, describe, expect, it, jest} from "@jest/globals";
import type {BridgeProfile} from "../../../../../src/platform/bridge/messages";
import type {AuthSnapshot, HostServices} from "../../../../../src/platform/contracts/hostServices";
import {type YouTubeLocale, type YouTubeSdkPort} from "../../../../../src/gameplay/local/types";
import {act, fireEvent, render, screen, waitFor} from "@testing-library/react-native";
import {BackHandler, Linking} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {ANDROID_ENTRY_INBOX_KEY} from "../entries/androidEntryInbox";
import {readPlayInstallReferrer} from "../hosted/playInstallReferrer";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {AndroidApp} from "../AndroidApp";
import type {HostedRaceScreenProps} from "../screens/HostedRaceScreen";
import type {HostedFirebaseClient, ProvisionedAccount} from "../hosted/firebaseClient";
import {calls, createFakeHostServices, subscribers} from "../test/fakeHostServices";
import {contentSource, createPort, expectScreen, press} from "../test/harness";


jest.mock("../hosted/playInstallReferrer", () => ({readPlayInstallReferrer: jest.fn(async () => null)}));

/** Isolates navigation ownership; the race controller's retirement is verified by its dedicated native tests. */
jest.mock("../screens/HostedRaceScreen", () => {
  /** Native primitives used by the isolated race-navigation boundary. */
  const {View, Text, Pressable} = require("react-native");
  return {HostedRaceScreen: ({challengeId, onBack, onActivityChange}: Pick<HostedRaceScreenProps, "challengeId" | "onBack" | "onActivityChange">) => <View testID="route-race">
    <Text testID="route-race-challenge">{challengeId ?? "public"}</Text>
    <Pressable testID="route-race-active" onPress={() => onActivityChange?.(true)}><Text>Join started</Text></Pressable>
    <Pressable testID="route-race-retired" onPress={onBack}><Text>Retirement confirmed</Text></Pressable>
  </View>};
});

/** Native payload inferred from the installed link-listener contract. */
type NativeLinkEvent = Parameters<Parameters<typeof Linking.addEventListener>[1]>[0];

/** Scripted outcomes of the fake client's connection attempts. */
type ClientScript = {
  /** Results of successive provisioning calls; an Error rejects that call. */
  provisioning: (ProvisionedAccount | Error | Promise<ProvisionedAccount>)[];
  /** Whether the first anonymous sign-in fails before provisioning is reached. */
  signInFailsOnce?: boolean;
};
/** Fake client plus its recorded calls. */
type FakeClient = HostedFirebaseClient & {
  /** Recorded sign-in and provisioning calls. */
  recorded: string[];
};
/** Builds a fake hosted client whose connection attempts follow a script. */
const createClient = (script: ClientScript): FakeClient => {
  /** Recorded calls. */
  const recorded: string[] = [];
  /** Whether the scripted sign-in failure has been consumed. */
  let signInFailed = false;
  return {
    recorded,
    projectId: "riddle-quest-test",
    usingEmulators: true,
    functions: {} as never,
    currentUser: () => null,
    onUserChanged: () => () => {},
    signInAnonymously: async () => {
      recorded.push("signIn");
      if (script.signInFailsOnce && !signInFailed) {
        signInFailed = true;
        throw new Error("auth/network-request-failed");
      }
      return {uid: "device-uid"} as never;
    },
    signOut: async () => {},
    loadUserDocument: async () => null,
    provisionAccount: async () => {
      recorded.push("provision");
      /** Next scripted outcome. */
      const next = script.provisioning.shift();
      if (!next) throw new Error("unscripted provisioning call");
      if (next instanceof Error) throw next;
      return next;
    },
    purchases: {} as never,
  };
};
/** A freshly created account. */
const created: ProvisionedAccount = {uid: "device-uid", created: true, coins: 300};
/** Renders the root with a scripted client, the fake services, and a port. */
const renderRoot = async (client: HostedFirebaseClient, port: YouTubeSdkPort = createPort(), onLocaleResolved?: (locale: YouTubeLocale) => void) => {
  /** Fake services shared with the hosted screen suite. */
  const services = createFakeHostServices();
  await render(
    <SafeAreaProvider>
      <AndroidApp sdk={port} contentSource={contentSource} client={client} services={services} onLocaleResolved={onLocaleResolved} />
    </SafeAreaProvider>,
  );
  return services;
};

describe("AndroidApp", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.mocked(readPlayInstallReferrer).mockResolvedValue(null);
    jest.spyOn(Linking, "getInitialURL").mockResolvedValue(null);
    jest.spyOn(Linking, "addEventListener").mockImplementation(() => ({remove: () => undefined}));
    calls.length = 0;
    subscribers.clear();
  });

  it("opens the Classic riddle, answer slots and keyboard directly, with modes and account behind Back", async () => {
    /** Client that provisions on the first attempt. */
    const client = createClient({provisioning: [created]});
    await renderRoot(client);
    await expectScreen("screen-hosted-game");
    expect(client.recorded).toEqual(["signIn", "provision"]);
    expect(screen.getByTestId("hosted-coins")).toHaveTextContent(/300$/u);
    expect(screen.getByTestId("hosted-riddle-text")).toHaveTextContent(/Augustus/u);
    expect(screen.getByTestId("hosted-slot-0")).toBeTruthy();
    expect(screen.getByTestId("key-R")).toBeTruthy();
    expect(screen.queryByTestId("screen-hosted-home")).toBeNull();
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual(["loadRiddle:classic:authoritative"]);
    await press("hosted-back");
    await expectScreen("screen-hosted-home");
    await press("hosted-play-daily");
    await expectScreen("screen-hosted-game");
    expect(calls).toContain("loadRiddle:challenge:buffered");
    await press("hosted-back");
    await press("show-account");
    await expectScreen("screen-account");
    expect(screen.getByTestId("account-status")).toHaveTextContent("Account created.");
    await press("back");
    await expectScreen("screen-hosted-home");
    // The account was confirmed once for the whole session, not per screen.
    expect(client.recorded).toEqual(["signIn", "provision"]);
  });

  it("keeps startup neutral and waits for provisioning and profile authority before loading a riddle", async () => {
    let finishProvision: (value: ProvisionedAccount) => void = () => {};
    let finishProfile: (value: null) => void = () => {};
    const client = createClient({provisioning: [new Promise(resolve => {finishProvision = resolve;})]});
    const loadProfile = jest.fn<HostServices["loadProfile"]>(() => new Promise(resolve => {finishProfile = resolve;}));
    const services = {...createFakeHostServices(), loadProfile};
    await render(<SafeAreaProvider><AndroidApp sdk={createPort()} contentSource={contentSource} client={client} services={services} /></SafeAreaProvider>);
    await waitFor(() => expect(client.recorded).toEqual(["signIn", "provision"]));
    expect(screen.getByTestId("account-status")).toHaveTextContent(/Loading/u);
    expect(screen.queryByText(/riddle-quest-test|Firebase|Global Game Account/u)).toBeNull();
    expect(screen.queryByTestId("account-connect")).toBeNull();
    expect(screen.queryByTestId("play-offline")).toBeNull();
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
    await act(() => {finishProvision(created);});
    await waitFor(() => expect(loadProfile).toHaveBeenCalledWith("device-uid"));
    expect(screen.queryByTestId("screen-hosted-game")).toBeNull();
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
    await act(() => {finishProfile(null);});
    await expectScreen("screen-hosted-game");
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual(["loadRiddle:classic:authoritative"]);
  });

  it("uses hardware Back to reveal the secondary menu and leaves its exit behavior intact", async () => {
    let back: Parameters<typeof BackHandler.addEventListener>[1] | undefined;
    const subscription = jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
      back = listener;
      return {remove: () => {if (back === listener) back = undefined;}};
    });
    try {
      await renderRoot(createClient({provisioning: [created]}));
      await expectScreen("screen-hosted-game");
      await act(() => {expect(back?.({type: "hardwareBackPress", timeStamp: 0})).toBe(true);});
      await expectScreen("screen-hosted-home");
      expect(back?.({type: "hardwareBackPress", timeStamp: 0})).toBe(false);
    } finally {
      subscription.mockRestore();
    }
  });

  it("offers offline play when the connection fails and keeps the failed state until a retry succeeds", async () => {
    /** Client whose first sign-in fails and whose first provisioning then succeeds. */
    const client = createClient({provisioning: [created], signInFailsOnce: true});
    await renderRoot(client);
    await expectScreen("screen-hosted-connect");
    await waitFor(() => expect(screen.getByTestId("account-status")).toHaveTextContent(/Sign-in failed/u));
    expect(screen.queryByTestId("screen-menu")).toBeNull();
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
    await press("play-offline");
    await expectScreen("screen-menu");
    expect(screen.getByTestId("play-online")).toHaveTextContent("Play online");
    await press("play-online");
    await expectScreen("screen-hosted-connect");
    await press("account-connect");
    await expectScreen("screen-hosted-game");
    expect(client.recorded).toEqual(["signIn", "signIn", "provision"]);
  });

  it("reports a provisioning failure distinctly", async () => {
    /** Client whose provisioning call is rejected. */
    const client = createClient({provisioning: [new Error("unavailable")]});
    await renderRoot(client);
    await waitFor(() => expect(screen.getByTestId("account-status")).toHaveTextContent(/could not be confirmed/u));
    expect(screen.getByTestId("account-connect")).toHaveTextContent("Retry");
    expect(screen.getByTestId("play-offline")).toBeTruthy();
    expect(screen.queryByTestId("screen-hosted-game")).toBeNull();
    expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
  });

  it("keeps offline Back on the local menu and resumes the same puzzle without changing saved progress", async () => {
    const listeners = new Set<Parameters<typeof BackHandler.addEventListener>[1]>();
    const subscription = jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
      listeners.add(listener);
      return {remove: () => {listeners.delete(listener);}};
    });
    const back = () => [...listeners].reverse().some(listener => listener({type: "hardwareBackPress", timeStamp: 0}) === true);
    try {
      const port = createPort();
      await renderRoot(createClient({provisioning: [new Error("unavailable")]}), port);
      await waitFor(() => expect(screen.getByTestId("play-offline")).toBeTruthy());
      await press("play-offline");
      await expectScreen("screen-menu");
      await press("start-classic");
      await expectScreen("screen-game");
      await press("key-R");
      const saved = port.saved();
      await act(() => {expect(back()).toBe(true);});
      await expectScreen("screen-menu");
      expect(screen.queryByTestId("screen-hosted-connect")).toBeNull();
      expect(screen.getByTestId("start-daily")).toBeDisabled();
      expect(port.saved()).toBe(saved);
      await press("show-progress");
      await expectScreen("screen-progress");
      await act(() => {expect(back()).toBe(true);});
      await expectScreen("screen-menu");
      await press("start-classic");
      await expectScreen("screen-game");
      expect(screen.getByTestId("slot-0")).toHaveTextContent("r");
      expect(port.saved()).toBe(saved);
      await act(() => {expect(back()).toBe(true);});
      expect(back()).toBe(false);
    } finally {subscription.mockRestore();}
  });

  it.each(["initial URL", "stored preview", "Play referrer"])("waits for a delayed %s before default play and never accepts a referral automatically", async source => {
    const token = "a".repeat(43), url = `riddlequest://referral?token=${token}`;
    let deliver: (value: string | null) => void = () => {};
    const deferred = new Promise<string | null>(resolve => {deliver = resolve;});
    if (source === "stored preview") await AsyncStorage.setItem(ANDROID_ENTRY_INBOX_KEY, JSON.stringify({version: 1, pending: {id: "stored-referral", url}, consumedInstallEntryUrl: null}));
    const originalRead = AsyncStorage.getItem;
    const read = source === "stored preview" ? jest.spyOn(AsyncStorage, "getItem").mockImplementation(key => key === ANDROID_ENTRY_INBOX_KEY ? deferred : originalRead(key)) : null;
    if (source === "initial URL") jest.spyOn(Linking, "getInitialURL").mockReturnValue(deferred);
    if (source === "Play referrer") jest.mocked(readPlayInstallReferrer).mockReturnValue(deferred);
    const bind = jest.fn(async () => ({alreadyBound: false, expiresAtMs: Date.now() + 60_000}));
    const client = {...createClient({provisioning: [created]}), referrals: {
      status: async () => ({kind: "ready" as const, canBind: true, bound: false, settled: false, rewardCoins: 100}),
      create: async () => ({token, expiresAtMs: Date.now() + 60_000, rewardCoins: 100}), bind,
    }};
    try {
      await renderRoot(client);
      await waitFor(() => expect(calls).toContain("loadProfile:device-uid"));
      expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
      await act(() => {deliver(source === "stored preview"
        ? JSON.stringify({version: 1, pending: {id: "stored-referral", url}, consumedInstallEntryUrl: null})
        : source === "Play referrer" ? `rq_entry=${encodeURIComponent(url)}` : url);});
      await expectScreen("referral-accept");
      expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
      expect(bind).not.toHaveBeenCalled();
      expect(await originalRead(ANDROID_ENTRY_INBOX_KEY)).toContain(url);
    } finally {read?.mockRestore();}
  });

  it("bounds optional startup reads and ignores initial URLs arriving after the deadline", async () => {
    jest.useFakeTimers();
    let deliver: (value: string | null) => void = () => {};
    jest.spyOn(Linking, "getInitialURL").mockImplementation(() => new Promise(resolve => {deliver = resolve;}));
    try {
      await renderRoot(createClient({provisioning: [created]}));
      expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual([]);
      await act(async () => {await jest.advanceTimersByTimeAsync(6_000);});
      await expectScreen("screen-hosted-game");
      expect(calls.filter(call => call.startsWith("loadRiddle:"))).toEqual(["loadRiddle:classic:authoritative"]);
      await act(() => {deliver(`riddlequest://race?challengeId=live_${"b".repeat(64)}`);});
      expect(screen.queryByTestId("route-race")).toBeNull();
    } finally {jest.useRealTimers();}
  });

  it("renders the device locale across the hosted screens and reports it to the host", async () => {
    /** Locale reported to the root's owner. */
    const resolved = jest.fn<(locale: YouTubeLocale) => void>();
    await renderRoot(createClient({provisioning: [created]}), createPort("", "es-ES"), resolved);
    await expectScreen("screen-hosted-game");
    expect(resolved).toHaveBeenCalledWith("es");
    expect(screen.getByTestId("hosted-submit")).toHaveTextContent("Enviar");
    await press("hosted-back");
    await expectScreen("screen-hosted-home");
    expect(screen.getByTestId("hosted-home-heading")).toHaveTextContent("Elige un acertijo");
    expect(screen.getByTestId("play-offline")).toHaveTextContent("Jugar sin conexión");
    await press("hosted-play-classic");
    await expectScreen("screen-hosted-game");
    expect(screen.getByTestId("hosted-submit")).toHaveTextContent("Enviar");
  });

  it("falls back to English when the device language cannot be read", async () => {
    /** Port whose language lookup rejects. */
    const port: YouTubeSdkPort = {
      ...createPort(),
      getLanguage: async () => {
        throw new Error("no-locale");
      },
    };
    await renderRoot(createClient({provisioning: [created]}), port);
    await expectScreen("screen-hosted-game");
    expect(screen.getByTestId("hosted-submit")).toHaveTextContent("Submit");
  });
  it("defers a second race invitation until the active race confirms retirement", async () => {
    /** Installed native URL callbacks receive the same event as the root adapter. */
    const listeners = new Set<(event: NativeLinkEvent) => void>();
    /** Restorable listener registration captures foreground navigation events. */
    const listenerSpy = jest.spyOn(Linking, "addEventListener").mockImplementation((_kind, callback) => {
      listeners.add(callback); return {remove: () => {listeners.delete(callback);}};
    });
    await renderRoot(createClient({provisioning: [created]})); await expectScreen("screen-hosted-game"); await press("hosted-back"); await expectScreen("screen-hosted-home");
    await press("show-race"); await expectScreen("route-race");
    /** New invitation remains queued until the active race retires. */
    const challengeId = `live_${"a".repeat(64)}`;
    await act(() => {for (const listener of listeners) listener({url: `riddlequest://race?challengeId=${challengeId}`});});
    expect(screen.getByTestId("route-race-challenge")).toHaveTextContent("public");
    await press("route-race-retired");
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(challengeId));
    listenerSpy.mockRestore();
  });

  it("queues a Daily link during a race and opens it only after retirement", async () => {
    /** Installed native URL callbacks receive the same event as the root adapter. */
    const listeners = new Set<(event: NativeLinkEvent) => void>();
    /** Restorable listener registration captures foreground navigation events. */
    const listenerSpy = jest.spyOn(Linking, "addEventListener").mockImplementation((_kind, callback) => {
      listeners.add(callback); return {remove: () => {listeners.delete(callback);}};
    });
    await renderRoot(createClient({provisioning: [created]})); await expectScreen("screen-hosted-game"); await press("hosted-back"); await expectScreen("screen-hosted-home");
    await press("show-race");
    await act(() => {for (const listener of listeners) listener({url: "riddlequest://daily"});});
    expect(screen.getByTestId("route-race")).toBeTruthy();
    expect(calls).not.toContain("loadRiddle:challenge:buffered");
    await press("route-race-retired"); await expectScreen("screen-hosted-game");
    expect(calls).toContain("loadRiddle:challenge:buffered"); listenerSpy.mockRestore();
  });

  it("ignores a duplicate current invitation without losing a different queued invitation", async () => {
    /** Installed native URL callbacks receive the same event as the root adapter. */
    const listeners = new Set<(event: NativeLinkEvent) => void>();
    /** Restorable listener registration captures foreground navigation events. */
    const listenerSpy = jest.spyOn(Linking, "addEventListener").mockImplementation((_kind, callback) => {
      listeners.add(callback); return {remove: () => {listeners.delete(callback);}};
    });
    /** Current and queued invitation handles remain distinct. */
    const first = `live_${"b".repeat(64)}`, second = `live_${"c".repeat(64)}`;
    await renderRoot(createClient({provisioning: [created]})); await expectScreen("screen-hosted-game");
    /** Delivers one native invitation to every installed root listener. */
    const receive = async (challengeId: string) => act(() => {
      for (const listener of listeners) listener({url: `riddlequest://race?challengeId=${challengeId}`});
    });
    await receive(first); await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(first));
    await press("route-race-active");
    await receive(second); await receive(first);
    expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(first);
    await press("route-race-retired");
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(second));
    listenerSpy.mockRestore();
  });

  it("restores an unaccepted Play invitation on ordinary cold launch and does not replay it after dismissal", async () => {
    /** Opaque server-issued private lobby handle, independently checked before joining. */
    const challengeId = `live_${"d".repeat(64)}`;
    jest.mocked(readPlayInstallReferrer).mockResolvedValue(`rq_entry=${encodeURIComponent(`riddlequest://race?challengeId=${challengeId}`)}`);
    await renderRoot(createClient({provisioning: [created]}));
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(challengeId));
    await screen.unmount();
    await renderRoot(createClient({provisioning: [created]}));
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(challengeId));
    await press("route-race-retired"); await expectScreen("screen-hosted-home");
    await screen.unmount();
    await renderRoot(createClient({provisioning: [created]}));
    await expectScreen("screen-hosted-game");
    expect(screen.queryByTestId("route-race")).toBeNull();
  });

  it("replaces a restored unaccepted preview when a newer cold direct link arrives", async () => {
    /** Stored preview must remain replaceable until an actual join begins. */
    const previous = `live_${"1".repeat(64)}`, latest = `live_${"2".repeat(64)}`;
    await AsyncStorage.setItem(ANDROID_ENTRY_INBOX_KEY, JSON.stringify({version: 1, pending: {id: "previous-preview", url: `riddlequest://race?challengeId=${previous}`}, consumedInstallEntryUrl: null}));
    /** Native initial URL can resolve after persisted state is displayed. */
    let deliver: (url: string | null) => void = () => {};
    jest.spyOn(Linking, "getInitialURL").mockImplementation(() => new Promise(resolve => {deliver = resolve;}));
    await renderRoot(createClient({provisioning: [created]}));
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(previous));
    await act(() => {deliver(`riddlequest://race?challengeId=${latest}`);});
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(latest));
  });

  it("keeps hosted startup independent of a slow Play read and prioritizes a direct invitation", async () => {
    /** Deferred optional Play read, deliberately resolved after a direct invitation. */
    let deliver: (value: string | null) => void = () => {};
    jest.mocked(readPlayInstallReferrer).mockImplementation(() => new Promise(resolve => {deliver = resolve;}));
    /** Newer direct input that must outrank optional installation metadata. */
    const direct = `live_${"e".repeat(64)}`, installed = `live_${"f".repeat(64)}`;
    jest.spyOn(Linking, "getInitialURL").mockResolvedValue(`riddlequest://race?challengeId=${direct}`);
    await renderRoot(createClient({provisioning: [created]}));
    await waitFor(() => expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(direct));
    await act(() => {deliver(`rq_entry=${encodeURIComponent(`riddlequest://race?challengeId=${installed}`)}`);});
    expect(screen.getByTestId("route-race-challenge")).toHaveTextContent(direct);
    await press("route-race-retired"); await expectScreen("screen-hosted-home");
    expect(screen.queryByTestId("route-race")).toBeNull();
  });

  it("opens a newer Daily link without consuming or being blocked by an unaccepted invitation", async () => {
    const challengeId = `live_${"3".repeat(64)}`;
    let receive: (event: NativeLinkEvent) => void = () => {};
    jest.spyOn(Linking, "addEventListener").mockImplementation((_event, listener) => {receive = listener; return {remove: () => undefined};});
    await AsyncStorage.setItem(ANDROID_ENTRY_INBOX_KEY, JSON.stringify({version: 1, pending: {id: "pending-preview", url: `riddlequest://race?challengeId=${challengeId}`}, consumedInstallEntryUrl: null}));
    await renderRoot(createClient({provisioning: [created]}));
    await expectScreen("route-race");
    await act(() => {receive({url: "riddlequest://daily"});});
    await expectScreen("screen-hosted-game");
    expect(calls).toContain("loadRiddle:challenge:buffered");
    expect(calls).not.toContain("loadRiddle:classic:authoritative");
    expect(await AsyncStorage.getItem(ANDROID_ENTRY_INBOX_KEY)).toContain(challengeId);
  });

  it("lets a dismissed preview return to Classic even when its receipt cannot be saved", async () => {
    const challengeId = `live_${"4".repeat(64)}`;
    await AsyncStorage.setItem(ANDROID_ENTRY_INBOX_KEY, JSON.stringify({version: 1, pending: {id: "pending-preview", url: `riddlequest://race?challengeId=${challengeId}`}, consumedInstallEntryUrl: null}));
    await renderRoot(createClient({provisioning: [created]}));
    await expectScreen("route-race");
    const write = jest.spyOn(AsyncStorage, "setItem").mockRejectedValue(new Error("storage unavailable"));
    try {
      await press("route-race-retired");
      await expectScreen("screen-hosted-home");
      await press("hosted-play-classic");
      await expectScreen("screen-hosted-game");
      expect(await AsyncStorage.getItem(ANDROID_ENTRY_INBOX_KEY)).toContain(challengeId);
    } finally {write.mockRestore();}
  });

  it("refreshes a pre-provision placeholder balance even when Play Billing is unavailable", async () => {
    /** Fresh account provisioning returns the actual starting balance. */
    const client = createClient({provisioning: [created]});
    /** Auth can observe a uid before the backend account document exists. */
    const placeholder: BridgeProfile = {username: "Player", coins: 0, level: 1, xp: 0, winStreak: 0, gamesPlayed: 0, wins: 0, achievements: [], classicIndex: 1};
    /** The existing shared mapper may temporarily publish its empty-document fallback. */
    let snapshot: AuthSnapshot = {user: {uid: "device-uid", isAnonymous: true}, profile: placeholder};
    /** Native root and home receive the same account-owned profile publications. */
    const observers = new Set<(value: AuthSnapshot) => void>();
    /** Explicit profile reads are independent of optional commerce recovery. */
    const loadProfile = jest.fn<HostServices["loadProfile"]>(async () => {
      expect(client.recorded).toContain("provision");
      /** Canonical document loaded only after provisioning has completed. */
      const profile = {...placeholder, username: "Android", coins: 300};
      snapshot = {...snapshot, profile};
      for (const listener of observers) listener(snapshot);
      return profile;
    });
    /** Authenticated services retain a placeholder until their explicit authoritative refresh. */
    const services: HostServices = {...createFakeHostServices(), loadProfile, auth: {subscribe: listener => {
      observers.add(listener); listener(snapshot); return () => {observers.delete(listener);};
    }}};
    await render(<SafeAreaProvider><AndroidApp sdk={createPort()} contentSource={contentSource} client={client} services={services} billing={null} /></SafeAreaProvider>);
    await expectScreen("screen-hosted-game");
    await waitFor(() => expect(screen.getByTestId("hosted-coins")).toHaveTextContent(/300$/u));
    expect(loadProfile).toHaveBeenCalledWith("device-uid");
  });

});
