import {Common, Events, PermissionUtils, Permissions, Platform, type DiscordSDK, type EventPayloadData} from "@discord/embedded-app-sdk";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";
import {installPlatformAudioOverride} from "../../../../src/gameplay/audio/platformAudio";
type Participant = {id: string; username: string; global_name?: string | null; nickname?: string};
export function createDiscordNativeSession(sdk: DiscordSDK, userId: string, onInvalidated: () => void) {
  let active = true, layout = 0, dialog = false, presenceTail = Promise.resolve();
  let state = {paused: document.hidden, participants: [] as Participant[], inviteAvailable: false};
  const listeners = new Set<() => void>(), pause = new Set<() => void>(), resume = new Set<() => void>();
  const stops: (() => void)[] = []; const audio = installPlatformAudioOverride(!state.paused);
  const publish = () => {for (const listener of listeners) listener();};
  const updatePause = () => {
    const paused = document.hidden || layout !== 0 || dialog;
    if (paused === state.paused) return; state = {...state, paused}; audio.setEnabled(!paused);
    for (const listener of paused ? pause : resume) listener(); publish();
  };
  type ObservedEvent = Events.CURRENT_USER_UPDATE | Events.ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE | Events.ACTIVITY_LAYOUT_MODE_UPDATE | Events.ORIENTATION_UPDATE | Events.THERMAL_STATE_UPDATE;
  const observe = <K extends ObservedEvent>(event: K, handler: (data: EventPayloadData<K>) => void) => {
    const listener = (data: EventPayloadData<K>) => {if (active) handler(data);};
    let subscribed = false;
    const stop = () => {if (subscribed) {subscribed = false; void (sdk.unsubscribe as (event: K, listener: (data: EventPayloadData<K>) => void) => Promise<unknown>)(event, listener).catch(() => {});}};
    stops.push(stop);
    void (sdk.subscribe as (event: K, listener: (data: EventPayloadData<K>) => void) => Promise<unknown>)(event, listener).then(() => {subscribed = true; if (!active) stop();}).catch(() => {});
  };
  observe(Events.CURRENT_USER_UPDATE, value => {if (value.id !== userId) onInvalidated();});
  observe(Events.ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE, value => {state = {...state, participants: value.participants}; publish();});
  observe(Events.ACTIVITY_LAYOUT_MODE_UPDATE, value => {layout = value.layout_mode; document.documentElement.dataset.discordLayout = String(layout); updatePause();});
  observe(Events.ORIENTATION_UPDATE, value => {document.documentElement.dataset.discordOrientation = String(value.screen_orientation);});
  observe(Events.THERMAL_STATE_UPDATE, value => {document.documentElement.dataset.discordThermal = value.thermal_state >= 2 ? "limited" : "normal";});
  document.documentElement.dataset.discordPlatform = sdk.platform;
  if (sdk.platform === Platform.DESKTOP) void sdk.commands.setConfig({use_interactive_pip: false}).catch(() => {});
  if (sdk.platform === Platform.MOBILE) void sdk.commands.setOrientationLockState({lock_state: Common.OrientationLockStateTypeObject.UNLOCKED,
    picture_in_picture_lock_state: Common.OrientationLockStateTypeObject.UNLOCKED, grid_lock_state: Common.OrientationLockStateTypeObject.UNLOCKED}).catch(() => {});
  document.addEventListener("visibilitychange", updatePause);
  void sdk.commands.getActivityInstanceConnectedParticipants().then(value => {if (active) {state = {...state, participants: value.participants}; publish();}}).catch(() => {});
  void sdk.commands.getPlatformBehaviors().then(value => {if (active) document.documentElement.dataset.discordKeyboardResize = String(value.iosKeyboardResizesView === true);}).catch(() => {});
  if (sdk.guildId) void sdk.commands.getChannelPermissions().then(value => {
    if (active) {state = {...state, inviteAvailable: PermissionUtils.can(Permissions.CREATE_INSTANT_INVITE, value.permissions)}; publish();}
  }).catch(() => {});
  const runDialog = async <T>(operation: () => Promise<T>): Promise<T> => {
    if (!active || dialog) throw new Error("discord-dialog-unavailable"); dialog = true; updatePause();
    try {return await operation();} finally {dialog = false; if (active) updatePause();}
  };
  const lifecycle: LifecycleCapability = {
    onPause(callback) {pause.add(callback); return () => {pause.delete(callback);};},
    onResume(callback) {resume.add(callback); return () => {resume.delete(callback);};},
  };
  return {
    sdk, lifecycle, isCurrent: () => active,
    subscribe(callback: () => void) {listeners.add(callback); return () => {listeners.delete(callback);};},
    getSnapshot: () => state, runDialog,
    async invite() {if (!state.inviteAvailable) throw new Error("discord-invite-unavailable"); await runDialog(() => sdk.commands.openInviteDialog());},
    async share(message: string) {return runDialog(() => sdk.commands.shareLink({message: message.slice(0, 250), custom_id: "riddle-quest"}));},
    setPlaying(playing: boolean) {
      // Serialize transitions; an old network response cannot overwrite a newer menu state.
      presenceTail = presenceTail.catch(() => {}).then(async () => {if (active) await sdk.commands.setActivity({activity: {type: 0, details: "Riddle Quest", state: playing ? "Playing" : "In the lobby", instance: true}});});
      void presenceTail.catch(() => {});
    },
    dispose() {audio.dispose();},
    retire() {if (!active) return; active = false; stops.forEach(stop => stop()); document.removeEventListener("visibilitychange", updatePause); audio.setEnabled(false); listeners.clear(); pause.clear(); resume.clear();},
  };
}
export type DiscordNativeSession = ReturnType<typeof createDiscordNativeSession>;
