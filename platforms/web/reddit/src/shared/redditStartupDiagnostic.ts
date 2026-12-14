const phases = ["session", "storage-read", "storage-write", "initialization", "player-data"] as const;
const stages = ["prepare-request", "send-request", "decode-response", "response-rejected", "deadline", "state-validation"] as const;
const safeErrorMessages = ["reddit-gateway-request-failed", "reddit-gateway-request-timed-out", "reddit-payload-invalid", "reddit-payload-too-large",
  "payload-protection-context-invalid", "payload-protection-invalid", "payload-protection-too-large", "payload-protection-request-mismatch",
  "Server connections must use HTTPS.", "A secure browser origin is required."] as const;
export type RedditStartupPhase = typeof phases[number];
export type RedditStartupStage = typeof stages[number];
export type RedditStartupDiagnostic = Readonly<{phase: RedditStartupPhase; stage: RedditStartupStage; status: number | null}>;

export const redditStartupPhase = (path: string): RedditStartupPhase | undefined => {
  switch (path) {
    case "/api/session": return "session";
    case "/api/storage/read": return "storage-read";
    case "/api/storage/write": return "storage-write";
    default: return undefined;
  }
};

export function createRedditStartupDiagnostic(phase: RedditStartupPhase, stage: RedditStartupStage, status?: number | null): RedditStartupDiagnostic {
  return Object.freeze({
    phase: phases.includes(phase) ? phase : "initialization",
    stage: stages.includes(stage) ? stage : "state-validation",
    status: typeof status === "number" && Number.isInteger(status) && status >= 200 && status <= 599 ? status : null,
  });
}

export class RedditStartupRequestError extends Error {
  readonly diagnostic: RedditStartupDiagnostic;
  readonly code: string;
  constructor(diagnostic: RedditStartupDiagnostic, code = "unavailable", error?: unknown) {
    const originalMessage: unknown = error instanceof Error ? Object.getOwnPropertyDescriptor(error, "message")?.value : undefined;
    super(safeErrorMessages.find(message => message === originalMessage) ??
      (diagnostic.stage === "deadline" ? "reddit-gateway-request-timed-out" : "reddit-gateway-request-failed"));
    this.diagnostic = createRedditStartupDiagnostic(diagnostic.phase, diagnostic.stage, diagnostic.status);
    this.code = diagnostic.stage === "deadline" ? "deadline-exceeded" : code;
  }
}

export const readRedditStartupDiagnostic = (error: unknown): RedditStartupDiagnostic | undefined => {
  try {return error instanceof RedditStartupRequestError
    ? createRedditStartupDiagnostic(error.diagnostic.phase, error.diagnostic.stage, error.diagnostic.status) : undefined;}
  catch {return undefined;}
};

const reportedBrowserPhases = new Set<RedditStartupPhase>();
export function reportRedditBrowserStartupFailure(diagnostic: RedditStartupDiagnostic): void {
  const safe = createRedditStartupDiagnostic(diagnostic.phase, diagnostic.stage, diagnostic.status);
  if (reportedBrowserPhases.has(safe.phase)) return;
  reportedBrowserPhases.add(safe.phase);
  try {console.warn(JSON.stringify({event: "rq-reddit-startup", runtime: "browser", ...safe}));}
  catch { /* Diagnostics cannot change request delivery or error handling. */ }
}
