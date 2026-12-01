import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";

export function showPlaygamaStartupError(root: HTMLElement, language = "en"): void {
  const locale = resolveYouTubeLocale(language);
  root.lang = locale;
  root.dir = youtubeDirection(locale);
  const message = document.createElement("p");
  message.role = "alert";
  message.textContent = youtubeText(locale, "operationFailed");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = youtubeText(locale, "retry");
  retry.addEventListener("click", () => window.location.reload());
  root.replaceChildren(message, retry);
}
