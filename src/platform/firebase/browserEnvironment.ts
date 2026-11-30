const web = import.meta.env.VITE_PLATFORM_TARGET === "web" && __WEB_ONLINE_CONFIG__.status === "configured" ? __WEB_ONLINE_CONFIG__.firebase : undefined;
/** Vite-provided Firebase runtime configuration. */
export const firebaseEnvironment = {
  apiKey: web?.apiKey ?? import.meta.env.VITE_FIREBASE_API_KEY,
  appId: web?.appId ?? import.meta.env.VITE_FIREBASE_APP_ID,
  authDomain: web?.authDomain ?? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  messagingSenderId: web?.messagingSenderId ?? import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  projectId: web?.projectId ?? import.meta.env.VITE_FIREBASE_PROJECT_ID,
  databaseUrl: web?.databaseUrl ?? import.meta.env.VITE_FIREBASE_DATABASE_URL,
  measurementId: import.meta.env.VITE_GOOGLE_ANALYTICS_MEASUREMENT_ID,
  sentryDsn: import.meta.env.VITE_SENTRY_DSN,
  sentryEnvironment: import.meta.env.VITE_SENTRY_ENVIRONMENT,
  sentryRelease: import.meta.env.VITE_SENTRY_RELEASE,
  appCheckSiteKey: import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY,
  functionsRegion: import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION,
  gameplayRegion: import.meta.env.VITE_FIREBASE_GAMEPLAY_REGION,
  jestRuntime: import.meta.env.VITE_JEST_RUNTIME,
  platformTarget: import.meta.env.VITE_PLATFORM_TARGET,
  production: import.meta.env.PROD,
} as const;
