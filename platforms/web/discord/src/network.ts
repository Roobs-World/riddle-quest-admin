import {patchUrlMappings} from "@discord/embedded-app-sdk";
import {discordConfiguration} from "./configuration";
let installed = false;
/** Installed before Firebase imports. Every outbound path belongs to one explicit portal mapping. */
export function installDiscordNetwork(): void {
  if (installed) return;
  const config = discordConfiguration(); if (!config) throw new Error("discord-not-configured");
  const mappings = [
    {prefix: "/functions", target: config.accountHost}, {prefix: "/gameplay", target: config.raceHost},
    {prefix: "/firebase-identity", target: "identitytoolkit.googleapis.com"},
    {prefix: "/firebase-token", target: "securetoken.googleapis.com"},
    {prefix: "/firebase-app-check", target: "firebaseappcheck.googleapis.com"},
  ];
  // The upstream matcher is permissive; enforce exact origins before it sees any URL.
  const allowed = new Set([window.location.origin, ...mappings.map(mapping => `https://${mapping.target}`)]);
  const validate = (input: string | URL) => {
    const url = new URL(input, window.location.href);
    if (url.username || url.password || !allowed.has(url.origin)) throw new Error("discord-network-origin-denied");
  };
  patchUrlMappings(mappings, {patchFetch: true, patchXhr: true, patchWebSocket: false, patchSrcAttributes: false});
  const mappedFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {validate(input instanceof Request ? input.url : input); return mappedFetch(input, init);};
  const mappedOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method: string, url: string | URL, asynchronous: boolean = true, username?: string | null, password?: string | null) {
    validate(url); mappedOpen.call(this, method, url, asynchronous, username, password);
  };
  // The shared live transport uses authenticated HTTP streaming, never RTDB or WebSockets.
  window.WebSocket = class extends WebSocket { constructor(_url: string | URL, _protocols?: string | string[]) { throw new Error("discord-websocket-unconfigured"); super(_url, _protocols); } };
  installed = true;
}
