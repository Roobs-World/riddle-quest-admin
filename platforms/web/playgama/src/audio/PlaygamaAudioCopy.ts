import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";

type AudioCopy = Readonly<{mute: string; unmute: string}>;

export const playgamaAudioCopy: Readonly<Record<YouTubeLocale, AudioCopy>> = {
  en: {mute: "Mute sound", unmute: "Turn sound on"},
  es: {mute: "Silenciar sonido", unmute: "Activar sonido"},
  pt: {mute: "Silenciar som", unmute: "Ativar som"},
  fr: {mute: "Couper le son", unmute: "Activer le son"},
  de: {mute: "Ton ausschalten", unmute: "Ton einschalten"},
  ja: {mute: "音を消す", unmute: "音を出す"},
  ko: {mute: "소리 끄기", unmute: "소리 켜기"},
  hi: {mute: "आवाज़ बंद करें", unmute: "आवाज़ चालू करें"},
  ru: {mute: "Выключить звук", unmute: "Включить звук"},
  tr: {mute: "Sesi kapat", unmute: "Sesi aç"},
  ar: {mute: "كتم الصوت", unmute: "تشغيل الصوت"},
  id: {mute: "Matikan suara", unmute: "Aktifkan suara"},
  it: {mute: "Disattiva audio", unmute: "Attiva audio"},
  nl: {mute: "Geluid uitzetten", unmute: "Geluid aanzetten"},
  pl: {mute: "Wyłącz dźwięk", unmute: "Włącz dźwięk"},
  vi: {mute: "Tắt âm thanh", unmute: "Bật âm thanh"},
};
