/** Compile-time target guard; Vite removes Facebook's unsupported iframe fallback. */
export const isFacebookWebTarget = import.meta.env.VITE_PLATFORM_TARGET === "facebook";

/** Targets whose own adapter may offer a player-requested video for one extra attempt (Facebook; standalone web guests). */
export const attemptRecoveryWebTarget = isFacebookWebTarget || import.meta.env.VITE_PLATFORM_TARGET === "web";

/** Jest's current release supports English independently of the other web targets. */
export const isJestWebTarget = import.meta.env.VITE_PLATFORM_TARGET === "jest";
