import configuration from "../leaderboard.config.json";
import type {LocalGameCompletion} from "../../../../src/gameplay/components/local/LocalGameApp";
import type {CrazyGamesApi} from "./crazyGamesSdk";
declare const __CRAZYGAMES_LEADERBOARD_ENABLED__: boolean;

async function encryptScore(score: number, key: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = Uint8Array.from(atob(key), character => character.charCodeAt(0));
  const algorithm = {name: "AES-GCM", iv};
  const imported = await crypto.subtle.importKey("raw", bytes, algorithm, false, ["encrypt"]);
  const ciphertext = await crypto.subtle.encrypt(algorithm, imported, new TextEncoder().encode(String(score)));
  const payload = new Uint8Array(iv.length + ciphertext.byteLength);
  payload.set(iv);
  payload.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...payload));
}

export function createCrazyGamesLeaderboard(api: CrazyGamesApi, owner: {
  isCurrent(): boolean;
  isSignedIn(): boolean;
}) {
  let active = true;
  let pending: number | null = null;
  let sending = false;
  let nextRequestAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const available = () => active && owner.isCurrent() && owner.isSignedIn() && !api.game.isOfflineMode;
  const send = async () => {
    if (!__CRAZYGAMES_LEADERBOARD_ENABLED__ || !available() || sending || pending === null ||
      typeof configuration.clientEncryptionKey !== "string" || typeof api.user.submitScore !== "function") return;
    const wait = nextRequestAt - performance.now();
    if (wait > 0) {
      if (!timer) timer = setTimeout(() => { timer = undefined; void send(); }, wait);
      return;
    }
    const score = pending;
    pending = null;
    sending = true;
    try {
      const encryptedScore = await encryptScore(score, configuration.clientEncryptionKey);
      if (!available()) return;
      nextRequestAt = performance.now() + configuration.cooldownSeconds * 1000;
      await api.user.submitScore({score, encryptedScore});
      // The provider intentionally masks validation failures; this is not rank acceptance.
    } catch {
      // A later committed win may submit a newer absolute total without duplicating points.
    } finally {
      sending = false;
      if (available() && pending !== null) void send();
    }
  };
  return {
    onCompletionCommitted(completion: Pick<LocalGameCompletion, "kind" | "totalWins">) {
      if (!__CRAZYGAMES_LEADERBOARD_ENABLED__ || !available() || completion.kind !== "win" ||
        !Number.isSafeInteger(completion.totalWins) || completion.totalWins < configuration.minValue ||
        completion.totalWins > configuration.maxValue) return;
      pending = Math.max(pending ?? 0, completion.totalWins);
      void send();
    },
    retire() {
      active = false;
      pending = null;
      if (timer) clearTimeout(timer);
      timer = undefined;
    },
  };
}
