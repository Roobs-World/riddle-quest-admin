const gates = [
  "Assigned Console app ID and native signed-player proof schema have not been verified.",
  "Yandex server identity/App Check exchange and its named Firebase client binding are not implemented.",
  "Native purchase verification, idempotent grants, provider-scoped live multiplayer and account deletion remain unbound.",
  "No native entry/build/artifact audit or hosted acceptance has been completed.",
];
console.error(`Yandex release is blocked. The old neutral review export is disabled.\n${gates.map(gate => `- ${gate}`).join("\n")}`);
process.exitCode = 1;
