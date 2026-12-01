import {z} from "zod";
import {webIdentityRequest, webOnlineConfiguration} from "./onlineConfiguration";

export const webCredentialsSchema = z.object({customToken: z.string().min(20).max(40_000), appCheckToken: z.string().min(20).max(40_000),
  appCheckExpiresInMs: z.literal(3_600_000), uid: z.string().regex(/^web_[a-f0-9]{40}$/u), accountGeneration: z.number().int().positive()}).strict();
export type WebCredentials = z.infer<typeof webCredentialsSchema>;
type GoogleIdentity = {initialize(options: {client_id: string; nonce: string; auto_select: false; callback: (result: {credential: string}) => void}): void;
  renderButton(element: HTMLElement, options: {type: "standard"; theme: "outline"; size: "large"}): void; disableAutoSelect(): void; cancel(): void};
declare global {interface Window {google?: {accounts: {id: GoogleIdentity}}}}
let loading: Promise<GoogleIdentity> | undefined;
function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (!webOnlineConfiguration()) return Promise.reject(new Error("web-online-unavailable"));
  return loading ??= new Promise((resolve, reject) => {
    if (window.google?.accounts.id) {resolve(window.google.accounts.id); return;}
    const script = document.createElement("script");
    const timer = setTimeout(() => {script.remove(); loading = undefined; reject(new Error("google-load-timeout"));}, 15_000);
    script.src = "https://accounts.google.com/gsi/client"; script.async = true; script.referrerPolicy = "no-referrer";
    script.onload = () => {clearTimeout(timer); if (window.google?.accounts.id) resolve(window.google.accounts.id); else {loading = undefined; reject(new Error("google-load-failed"));}};
    script.onerror = () => {clearTimeout(timer); loading = undefined; reject(new Error("google-load-failed"));};
    document.head.append(script);
  });
}
export async function mountWebSignIn(element: HTMLElement, input: {recreate: boolean; purpose: "signin" | "delete"},
  current: () => boolean, onCredential: (value: WebCredentials | {deleted: true}) => void, onError: (error: unknown) => void): Promise<() => void> {
  const config = webOnlineConfiguration();
  if (!config) throw new Error("web-online-unavailable");
  const [google, raw] = await Promise.all([loadGoogleIdentity(), webIdentityRequest("beginWebIdentity", input)]);
  const challenge = z.object({challengeId: z.string().regex(/^[a-f0-9]{48}$/u), nonce: z.string().regex(/^[A-Za-z0-9_-]{43}$/u), expiresAtMs: z.number().int()}).strict().parse(raw);
  if (!current()) return () => {};
  let active = true, submitted = false;
  google.initialize({client_id: config.googleClientId, nonce: challenge.nonce, auto_select: false, callback: result => {
    if (!active || !current() || submitted) return;
    submitted = true;
    void webIdentityRequest("exchangeWebIdentity", {challengeId: challenge.challengeId, credential: result.credential}).then(value => {
      if (active && current()) onCredential(input.purpose === "delete" ? z.object({deleted: z.literal(true)}).strict().parse(value) : webCredentialsSchema.parse(value));
    }).catch(error => {if (active && current()) onError(error);});
  }});
  google.renderButton(element, {type: "standard", theme: "outline", size: "large"});
  return () => {active = false; google.cancel(); element.replaceChildren();};
}
