import {CustomProvider, getToken, initializeAppCheck, setTokenAutoRefreshEnabled, type AppCheck} from "firebase/app-check";
import {firebaseApp} from "../../../../src/platform/firebase/browserClient";
import {firebaseEnvironment} from "../../../../src/platform/firebase/browserEnvironment";

type TokenProvider = () => Promise<{token: string; expireTimeMillis: number}>;
let instance: AppCheck | undefined;
let currentProvider: TokenProvider | undefined;

export async function initializeCrazyGamesAppCheck(provider: TokenProvider): Promise<() => void> {
  if (firebaseEnvironment.platformTarget !== "crazygames") throw new Error("crazygames-app-check-target");
  currentProvider = provider;
  instance ??= initializeAppCheck(firebaseApp, {
    provider: new CustomProvider({getToken: () => {
      if (!currentProvider) throw new Error("crazygames-app-check-retired");
      return currentProvider();
    }}),
    isTokenAutoRefreshEnabled: false,
  });
  const retire = () => {
    if (currentProvider !== provider) return;
    currentProvider = undefined;
    if (instance) setTokenAutoRefreshEnabled(instance, false);
  };
  try {
    await getToken(instance, true);
    if (currentProvider !== provider) throw new Error("crazygames-app-check-superseded");
    setTokenAutoRefreshEnabled(instance, true);
    return retire;
  } catch (error) { retire(); throw error; }
}
