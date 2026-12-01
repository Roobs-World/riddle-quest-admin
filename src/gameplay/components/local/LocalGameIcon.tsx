import {useId, type ReactNode} from "react";

type LocalGameIconKind = "classic" | "daily" | "coin" | "trophy" | "skip" | "moon" | "medal" | "check" | "backspace" | "spark" | "target" | "hint";

export function localAchievementIcon(id: string): LocalGameIconKind {
  if (id.startsWith("classic_")) return "classic";
  if (id.startsWith("daily_")) return "daily";
  if (id.startsWith("streak_")) return "spark";
  if (id.startsWith("hint_")) return "hint";
  if (id.startsWith("efficient_") || id.startsWith("win_rate_")) return "target";
  if (id === "first_win" || id.startsWith("wins_")) return "trophy";
  return "medal";
}

export function LocalGameIcon({kind, label, className = ""}: {
  kind: LocalGameIconKind;
  label?: string;
  className?: string;
}) {
  const gradientId = useId();
  const gold = `url(#${gradientId})`;
  const art: Record<LocalGameIconKind, ReactNode> = {
    classic: <>
      <path d="M14 11h20l16 10v34H14a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5Z" fill="#282b68" stroke="#b9b1ff" strokeWidth="2.5"/>
      <path d="M34 11v11h16M15 48h35" fill="none" stroke="#b9b1ff" strokeWidth="2.5"/>
      <path d="m30 24 3.2 6.5 7.2 1-5.2 5.1 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2-5.2-5.1 7.2-1Z" fill={gold}/>
      <path d="M56 9v8m-4-4h8" stroke="#91dcf3" strokeWidth="2.5" strokeLinecap="round"/>
    </>,
    daily: <>
      <rect x="10" y="15" width="44" height="41" rx="8" fill="#292b64" stroke="#b9b1ff" strokeWidth="2.5"/>
      <path d="M10 27h44M22 10v11m20-11v11" stroke="#b9b1ff" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="32" cy="40" r="7" fill={gold}/>
      <path d="M32 29v2m0 18v2M21 40h2m18 0h2m-19-8 2 2m12 12 2 2m0-16-2 2M26 46l-2 2" stroke="#ffe298" strokeWidth="2" strokeLinecap="round"/>
    </>,
    coin: <>
      <circle cx="32" cy="33" r="24" fill="#916121"/>
      <circle cx="32" cy="30" r="24" fill={gold} stroke="#ffe9a7" strokeWidth="2"/>
      <circle cx="32" cy="30" r="18" fill="none" stroke="#b27824" strokeWidth="2"/>
      <path d="m32 17 4 8 9 1.3-6.5 6.3 1.5 9-8-4.3-8 4.3 1.5-9-6.5-6.3 9-1.3Z" fill="#9c661f"/>
    </>,
    trophy: <>
      <path d="M19 13H9v8c0 8 5 12 13 12m23-20h10v8c0 8-5 12-13 12" fill="none" stroke="#dca946" strokeWidth="4"/>
      <path d="M18 9h28v15c0 10-6 16-14 16S18 34 18 24Z" fill={gold} stroke="#ffe9a7" strokeWidth="2"/>
      <path d="M32 40v9m-12 6h24l-3-6H23Z" fill="#c7beff" stroke="#c7beff" strokeWidth="3" strokeLinejoin="round"/>
      <path d="m32 15 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8Z" fill="#a86b23"/>
    </>,
    skip: <>
      <circle cx="32" cy="32" r="25" fill="#292b64" stroke="#aaa3ef" strokeWidth="2"/>
      <path d="m23 20 17 12-17 12Z" fill={gold}/>
      <path d="M43 20v24" stroke="#ffe298" strokeWidth="4" strokeLinecap="round"/>
    </>,
    moon: <>
      <path d="M43 10a25 25 0 1 0 12 36A23 23 0 0 1 43 10Z" fill="#b4a4f7" stroke="#ded7ff" strokeWidth="2"/>
      <path d="m47 13 2.2 5.8L55 21l-5.8 2.2L47 29l-2.2-5.8L39 21l5.8-2.2Z" fill={gold}/>
      <circle cx="56" cy="8" r="2" fill="#ffe298"/>
    </>,
    medal: <>
      <path d="m17 8 7 22h16l7-22H35l-3 13-3-13Z" fill="#8470d8" stroke="#c7beff" strokeWidth="2"/>
      <circle cx="32" cy="40" r="17" fill={gold} stroke="#ffe9a7" strokeWidth="2"/>
      <path d="m32 29 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2 1.2-6.8-5-4.9 6.9-1Z" fill="#a66c22"/>
    </>,
    check: <path d="m13 32 12 12 26-27" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>,
    backspace: <>
      <path d="m8 32 13-17h35v34H21Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
      <path d="m31 25 14 14m0-14L31 39" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
    </>,
    spark: <>
      <circle cx="32" cy="32" r="25" fill="#30245d" stroke="#b6a1ed" strokeWidth="2"/>
      <path d="m36 7-20 28h14l-2 22 20-30H34Z" fill={gold} stroke="#ffe9a7" strokeWidth="2" strokeLinejoin="round"/>
    </>,
    target: <>
      <circle cx="30" cy="34" r="23" fill="#2d2a64" stroke="#b9b1ff" strokeWidth="2"/>
      <circle cx="30" cy="34" r="14" fill="none" stroke="#b9b1ff" strokeWidth="2"/>
      <circle cx="30" cy="34" r="5" fill={gold}/>
      <path d="m30 34 23-23m-11 2 1 9 9 1 7-7-9-1-1-9Z" fill={gold} stroke="#ffe298" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </>,
    hint: <>
      <path d="M20 37a18 18 0 1 1 24 0l-3 7H23Z" fill={gold} stroke="#ffe9a7" strokeWidth="2"/>
      <path d="M24 49h16m-14 6h12M28 31l4 5 4-5m-4 5v8" fill="none" stroke="#c7beff" strokeWidth="3" strokeLinecap="round"/>
    </>,
  };
  return <svg className={`yt-art-icon ${className}`} viewBox="0 0 64 64" fill="none"
    role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
    <defs><linearGradient id={gradientId} x1="16" y1="8" x2="48" y2="56" gradientUnits="userSpaceOnUse">
      <stop stopColor="#fff0b1"/><stop offset="0.48" stopColor="#f6ce61"/><stop offset="1" stopColor="#d79430"/>
    </linearGradient></defs>
    {art[kind]}
  </svg>;
}
