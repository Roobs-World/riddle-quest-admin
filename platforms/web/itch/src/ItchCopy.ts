import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";

/** Browser storage and privacy copy for every bundled game language. */
const copy: Record<YouTubeLocale, Readonly<{localSave: string; privacy: string}>> = {
  en: {localSave: "Progress is saved only in this browser.", privacy: "Privacy policy"},
  es: {localSave: "El progreso se guarda solo en este navegador.", privacy: "Política de privacidad"},
  pt: {localSave: "O progresso é salvo apenas neste navegador.", privacy: "Política de privacidade"},
  fr: {localSave: "La progression est enregistrée uniquement dans ce navigateur.", privacy: "Politique de confidentialité"},
  de: {localSave: "Der Fortschritt wird nur in diesem Browser gespeichert.", privacy: "Datenschutzerklärung"},
  ja: {localSave: "進行状況はこのブラウザにのみ保存されます。", privacy: "プライバシーポリシー"},
  ko: {localSave: "진행 상황은 이 브라우저에만 저장됩니다.", privacy: "개인정보 처리방침"},
  hi: {localSave: "प्रगति केवल इस ब्राउज़र में सहेजी जाती है।", privacy: "गोपनीयता नीति"},
  ru: {localSave: "Прогресс сохраняется только в этом браузере.", privacy: "Политика конфиденциальности"},
  tr: {localSave: "İlerleme yalnızca bu tarayıcıda kaydedilir.", privacy: "Gizlilik politikası"},
  ar: {localSave: "يُحفظ التقدم في هذا المتصفح فقط.", privacy: "سياسة الخصوصية"},
  id: {localSave: "Progres hanya disimpan di browser ini.", privacy: "Kebijakan privasi"},
  it: {localSave: "I progressi vengono salvati solo in questo browser.", privacy: "Informativa sulla privacy"},
  nl: {localSave: "Voortgang wordt alleen in deze browser opgeslagen.", privacy: "Privacybeleid"},
  pl: {localSave: "Postępy są zapisywane tylko w tej przeglądarce.", privacy: "Polityka prywatności"},
  vi: {localSave: "Tiến trình chỉ được lưu trong trình duyệt này.", privacy: "Chính sách quyền riêng tư"},
};

export const itchCopy = (locale: YouTubeLocale) => copy[locale];
