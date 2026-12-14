import {useState, useSyncExternalStore} from "react";
import type {GamePixRuntime, GamePixFriend} from "../sdkTypes";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../../src/localization/copy/localGameCopy";
import {tr} from "../../../../../src/localization/browser/i18n";
import {gamePixCopy} from "../copy";
import {boundedSdkCall} from "./GamePixClient";
import type {createGamePixMatchmaking} from "./matchmaking";

export function GamePixNativeMenu({sdk, rooms, locale, disabled}: {sdk: GamePixRuntime;
  rooms: ReturnType<typeof createGamePixMatchmaking>; locale: YouTubeLocale; disabled: boolean}) {
  const room = useSyncExternalStore(rooms.subscribe, rooms.getRoom, () => null);
  const [friends, setFriends] = useState<readonly GamePixFriend[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const copy = gamePixCopy[locale];
  const refresh = async () => {
    const result = await boundedSdkCall(sdk.user.getFriends());
    if (!result.success || result.code !== 200 || !Array.isArray(result.friends) || result.friends.length > 200) throw new Error("gamepix-friends-unavailable");
    setFriends(result.friends.filter(friend => typeof friend.id === "string" && friend.id.length > 0 && friend.id.length <= 128));
  };
  const run = (operation: () => Promise<unknown>) => {
    if (disabled || busy) return;
    setBusy(true); setError(false);
    void operation().catch(() => setError(true)).finally(() => setBusy(false));
  };
  const joinable = !!room?.challengeId && room.phase === "searching" && room.opponent === null;
  return <aside className="gpx-menu" aria-busy={busy}>
    <button type="button" disabled={disabled || busy} onClick={() => run(refresh)}>{copy.friends}</button>
    <button type="button" disabled={disabled || busy} onClick={() => run(async () => {
      const result = await boundedSdkCall(sdk.user.showBackpack());
      if (!result.success || result.code !== 200) throw new Error("gamepix-backpack-unavailable");
    })}>{copy.backpack}</button>
    {joinable && <>
      <button type="button" disabled={disabled || busy} onClick={() => run(async () => {
        if (await rooms.live.shareChallenge?.({challengeId: room.challengeId!}) !== "success") throw new Error("gamepix-invite-unavailable");
      })}>{tr("Race.CHALLENGE_FRIEND")}</button>
      <button type="button" disabled={disabled || busy} onClick={() => run(rooms.copyInviteLink)}>{copy.copyLink}</button>
    </>}
    {error && <p role="alert">{youtubeText(locale, "operationFailed")}</p>}
    {friends && <section aria-label={copy.friends}>
      {friends.length === 0 && <p>{copy.noFriends}</p>}
      <ul>{friends.map(friend => <li key={friend.id}>
        <span>{(typeof friend.displayName === "string" ? friend.displayName : typeof friend.username === "string" ? friend.username : copy.friends).slice(0, 80)}</span>
        <button type="button" disabled={disabled || busy || !friend.isOnline || !friend.isInThisGame || !friend.isJoinable}
          onClick={() => run(async () => {
            const result = await boundedSdkCall(sdk.multiplayer.joinFriend(friend.id));
            if (result.code === 409) await refresh();
            // 200 acknowledges the request; only the join listener and server admission enter a room.
            if (!result.success || result.code !== 200) throw new Error("gamepix-friend-unavailable");
          })}>{tr("Navigation.PLAY_BUTTON")}</button>
      </li>)}</ul>
      <button type="button" onClick={() => setFriends(null)}>{youtubeText(locale, "back")}</button>
    </section>}
  </aside>;
}
