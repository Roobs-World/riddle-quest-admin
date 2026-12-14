import {AsyncLocalStorage} from "node:async_hooks";
const deadlines = new AsyncLocalStorage<number>();
export const withDiscordApiDeadline = <T>(milliseconds: number, operation: () => Promise<T>): Promise<T> => deadlines.run(Date.now() + milliseconds, operation);
export function discordRequestTimeout(): number {
  const deadline = deadlines.getStore();
  if (deadline === undefined) return 10_000;
  const remaining = deadline - Date.now();
  if (remaining < 500) throw new Error("discord-operation-deadline");
  return Math.min(4000, remaining);
}
