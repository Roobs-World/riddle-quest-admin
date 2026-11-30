import {discordApi, discordObject} from "../api/client";
import {discordApplicationId, discordBotToken, requireDiscordSecret, snowflake} from "../auth/config";

export const validDiscordInstance = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,200}$/u.test(value);
/** Client instance hints are accepted only after the Bot API confirms immutable user membership. */
export async function verifyDiscordMembership(instanceId: string, discordUserId: string): Promise<void> {
  if (!validDiscordInstance(instanceId) || !snowflake(discordUserId)) throw new Error("discord-invalid-membership");
  const applicationId = discordApplicationId();
  const data = discordObject(await discordApi(`/applications/${applicationId}/activity-instances/${instanceId}`,
    `Bot ${requireDiscordSecret(discordBotToken.value())}`));
  if (data.application_id !== applicationId || data.instance_id !== instanceId || !Array.isArray(data.users) ||
      data.users.length > 10_000 || !data.users.every(snowflake) || !data.users.includes(discordUserId)) throw new Error("discord-membership-unavailable");
}
