import {useEffect, useRef, useState} from "react";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {crazyGamesCopy} from "./crazyGamesCopy";
import {crazyGamesAvatar, type CrazyGamesFriendsPage} from "./crazyGamesSdk";
import type {CrazyGamesSession} from "./CrazyGamesSdkPort";

type Props = Readonly<{session: CrazyGamesSession; locale: YouTubeLocale; disabled: boolean; showBanner: boolean}>;
function MenuBanner({session, locale}: Pick<Props, "session" | "locale">) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => container.current ? session.attachMenuBanner(container.current) : undefined, [session]);
  return <aside className="crazygames-ad" aria-label={crazyGamesCopy[locale].advertisement}>
    <small>{crazyGamesCopy[locale].advertisement}</small>
    <div ref={container} id={session.bannerId} className="crazygames-banner" />
  </aside>;
}

function Friends({session, locale, disabled}: Omit<Props, "showBanner">) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<CrazyGamesFriendsPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const copy = crazyGamesCopy[locale];
  const panelId = `${session.bannerId}-friends`;
  useEffect(() => {
    if (!open || disabled) return;
    let active = true;
    setLoading(true); setFailed(false); setResponse(null);
    void session.listFriends(page).then(result => { if (active) setResponse(result); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, open, page, retry, disabled]);
  return <section className="crazygames-friends">
    <button type="button" disabled={disabled} aria-expanded={open} aria-controls={panelId}
      onClick={() => setOpen(value => !value)}>{copy.friends}</button>
    {open && <div id={panelId} className="crazygames-friends-panel" aria-busy={loading}>
      {loading && <p role="status">{youtubeText(locale, "loading")}</p>}
      {failed && <><p role="status">{youtubeText(locale, "operationFailed")}</p>
        <button type="button" disabled={disabled} onClick={() => setRetry(value => value + 1)}>{youtubeText(locale, "retry")}</button></>}
      {response && <>
        {response.friends.length === 0 ? <p>{copy.noFriends}</p> : <ul>{response.friends.map(friend => {
          const avatar = crazyGamesAvatar(friend);
          return <li key={friend.id}>{avatar && <img src={avatar} width="32" height="32" alt="" referrerPolicy="no-referrer" loading="lazy" />}
            <span>{friend.username}</span></li>;
        })}</ul>}
        <nav aria-label={copy.friends}>
          <button type="button" disabled={disabled || loading || page === 1} onClick={() => setPage(value => value - 1)}>{copy.previous}</button>
          <span>{page}</span>
          <button type="button" disabled={disabled || loading || !response.hasMore} onClick={() => setPage(value => value + 1)}>{copy.next}</button>
        </nav>
      </>}
    </div>}
  </section>;
}

/** The game stores account and gameplay data, so CrazyGames requires an in-game Privacy Policy and Terms notice. */
function LegalLinks({locale}: Pick<Props, "locale">) {
  const copy = crazyGamesCopy[locale];
  const base = `https://roobsworld.com/riddle-quest/${locale}`;
  return <nav className="crazygames-legal" aria-label={`${copy.privacy} / ${copy.terms}`}>
    <a href={`${base}/privacy-policy`} target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
    <a href={`${base}/terms-of-use`} target="_blank" rel="noopener noreferrer">{copy.terms}</a>
  </nav>;
}

export function CrazyGamesMenu({session, locale, disabled, showBanner}: Props) {
  return <div className="crazygames-menu-footer">
    {session.friendsAvailable && <Friends session={session} locale={locale} disabled={disabled} />}
    {showBanner && <MenuBanner session={session} locale={locale} />}
    <LegalLinks locale={locale} />
  </div>;
}
