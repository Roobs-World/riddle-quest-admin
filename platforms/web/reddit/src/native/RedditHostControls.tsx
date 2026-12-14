import {useState} from "react";
import {useTranslator} from "../../../../../src/localization/browser/i18n";
import type {RedditNativeActions} from "./RedditNativeActions";
import "./redditNative.css";

export function RedditHostControls({actions}: {actions: RedditNativeActions}) {
  const tr = useTranslator();
  const [leaving, setLeaving] = useState(false);
  return <nav className="reddit-host-controls" aria-label="Reddit">
    <button type="button" disabled={leaving} aria-busy={leaving} onClick={event => {
      setLeaving(true);
      void actions.returnToPost(event.nativeEvent).finally(() => setLeaving(false));
    }}>{tr("RedditPlatform.RETURN_TO_POST")}</button>
    <details>
      <summary>{tr("AboutLegal.TITLE")}</summary>
      <div className="reddit-host-menu">
        {actions.communityAvailable && <button type="button" onClick={() => actions.openCommunity()}>{tr("RedditPlatform.COMMUNITY")}</button>}
        <button type="button" onClick={() => actions.openTerms()}>{tr("Settings.TERMS_BUTTON")}</button>
        <button type="button" onClick={() => actions.openPrivacy()}>{tr("RedditPlatform.PRIVACY_POLICY")}</button>
      </div>
    </details>
  </nav>;
}
