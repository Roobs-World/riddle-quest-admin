export function discordConfiguration() {
  const applicationId = import.meta.env.VITE_DISCORD_APPLICATION_ID as string | undefined;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  if (!applicationId || !/^[0-9]{17,20}$/u.test(applicationId) || !projectId || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/u.test(projectId) ||
    !import.meta.env.VITE_FIREBASE_API_KEY || !import.meta.env.VITE_FIREBASE_APP_ID || window.location.origin !== `https://${applicationId}.discordsays.com`) return null;
  return {applicationId, projectId, accountHost: `us-central1-${projectId}.cloudfunctions.net`, raceHost: `europe-west1-${projectId}.cloudfunctions.net`};
}
