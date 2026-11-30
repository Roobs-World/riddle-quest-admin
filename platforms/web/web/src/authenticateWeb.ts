import {z} from "zod";
import {type WebCredentials} from "./identity";
import {webIdentityRequest} from "./onlineConfiguration";

let authenticationTail = Promise.resolve();
let authenticatedOwner: symbol | undefined;
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const pending = authenticationTail.then(operation);
  authenticationTail = pending.then(() => undefined, () => undefined);
  return pending;
}
export async function authenticateWeb(initial: WebCredentials, lifetime: {isCurrent: () => boolean; onInvalidated: () => void}) {
  const [{auth}, {signInWithCustomToken, signOut}, {initializeWebAppCheck}] = await Promise.all([
    import("../../../../src/platform/firebase/browserClient"), import("firebase/auth"), import("./WebFirebaseAppCheck"),
  ]);
  let active = true, first = true;
  const owner = Symbol("web-authentication");
  let stopAppCheck = () => {};
  const current = () => active && lifetime.isCurrent();
  const assertCurrent = () => {if (!current()) throw new Error("web-authentication-retired");};
  const retire = () => {
    if (!active) return;
    active = false; stopAppCheck();
    void serialize(async () => {
      if (authenticatedOwner === owner) {authenticatedOwner = undefined; if (auth.currentUser?.uid === initial.uid) await signOut(auth);}
    }).catch(() => {});
  };
  try {
    await serialize(async () => {
      assertCurrent();
      stopAppCheck = await initializeWebAppCheck(async () => {
        try {
          assertCurrent();
          if (first) {first = false; return {token: initial.appCheckToken, expireTimeMillis: Date.now() + initial.appCheckExpiresInMs};}
          if (auth.currentUser?.uid !== initial.uid) throw new Error("web-account-changed");
          const token = await auth.currentUser.getIdToken();
          const value = z.object({appCheckToken: z.string().min(20).max(40_000), appCheckExpiresInMs: z.literal(3_600_000),
            uid: z.literal(initial.uid), accountGeneration: z.literal(initial.accountGeneration)}).strict().parse(await webIdentityRequest("renewWebAppCheck", {}, token));
          assertCurrent();
          return {token: value.appCheckToken, expireTimeMillis: Date.now() + value.appCheckExpiresInMs};
        } catch (error) {retire(); lifetime.onInvalidated(); throw error;}
      });
      assertCurrent(); authenticatedOwner = owner;
      const user = await signInWithCustomToken(auth, initial.customToken);
      if (!current() || user.user.uid !== initial.uid) {await signOut(auth); throw new Error("web-account-changed");}
    });
    assertCurrent();
    return {uid: initial.uid, accountGeneration: initial.accountGeneration, retire};
  } catch (error) {retire(); throw error;}
}
