import {createHmac} from "node:crypto";
import {gameJoltRequest} from "../api/client";
import {requireGameJoltUidSecret} from "./config";

export type GameJoltCredentials = {username: string; gameToken: string};
export function parseGameJoltCredentials(body: unknown): GameJoltCredentials {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid-gamejolt-credentials");
  const value = body as Record<string, unknown>;
  if (typeof value.username !== "string" || !/^[A-Za-z0-9_-]{1,100}$/u.test(value.username) ||
      typeof value.gameToken !== "string" || !/^[\x21-\x7e]{1,256}$/u.test(value.gameToken)) throw new Error("invalid-gamejolt-credentials");
  return {username: value.username, gameToken: value.gameToken};
}
export const providerCredentials = (credentials: GameJoltCredentials) => ({username: credentials.username, user_token: credentials.gameToken});

export async function readGameJoltPublicUser(credentials: GameJoltCredentials) {
  const profile = await gameJoltRequest("users/", {username: credentials.username});
  const users = profile.users;
  const user = Array.isArray(users) && users.length === 1 ? users[0] : undefined;
  if (!user || typeof user !== "object" || !/^[1-9][0-9]{0,15}$/u.test(String(user.id)) ||
      typeof user.username !== "string" || user.username.toLowerCase() !== credentials.username.toLowerCase() ||
      user.status !== "Active") throw new Error("invalid-gamejolt-user");
  return {userId: String(user.id), username: user.username as string};
}

export async function verifyGameJoltCredentials(credentials: GameJoltCredentials) {
  await gameJoltRequest("users/auth/", providerCredentials(credentials));
  return readGameJoltPublicUser(credentials);
}

/** Purpose-separated retained verifier; never stores the reusable native bearer credential. */
export function gameJoltTokenFingerprint(identityId: string, generation: number, token: string, secret: string): string {
  return createHmac("sha256", requireGameJoltUidSecret(secret))
    .update(`gamejolt-deletion-credential-v1\0${identityId}\0${generation}\0${token}`).digest("hex");
}
