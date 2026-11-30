import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";

/** Provider-only account and storage copy for every bundled game language. */
const copy: Record<YouTubeLocale, Readonly<{login: string; localSave: string; privacy: string}>> = {
  en: {login: "Log in", localSave: "Progress is saved only in this browser.", privacy: "Privacy policy"},
  es: {login: "Iniciar sesión", localSave: "El progreso se guarda solo en este navegador.", privacy: "Política de privacidad"},
  pt: {login: "Entrar", localSave: "O progresso é salvo apenas neste navegador.", privacy: "Política de privacidade"},
  fr: {login: "Se connecter", localSave: "La progression est enregistrée uniquement dans ce navigateur.", privacy: "Politique de confidentialité"},
  de: {login: "Anmelden", localSave: "Der Fortschritt wird nur in diesem Browser gespeichert.", privacy: "Datenschutzerklärung"},
  ja: {login: "ログイン", localSave: "進行状況はこのブラウザにのみ保存されます。", privacy: "プライバシーポリシー"},
  ko: {login: "로그인", localSave: "진행 상황은 이 브라우저에만 저장됩니다.", privacy: "개인정보 처리방침"},
  hi: {login: "लॉग इन करें", localSave: "प्रगति केवल इस ब्राउज़र में सहेजी जाती है।", privacy: "गोपनीयता नीति"},
  ru: {login: "Войти", localSave: "Прогресс сохраняется только в этом браузере.", privacy: "Политика конфиденциальности"},
  tr: {login: "Giriş yap", localSave: "İlerleme yalnızca bu tarayıcıda kaydedilir.", privacy: "Gizlilik politikası"},
  ar: {login: "تسجيل الدخول", localSave: "يُحفظ التقدم في هذا المتصفح فقط.", privacy: "سياسة الخصوصية"},
  id: {login: "Masuk", localSave: "Progres hanya disimpan di browser ini.", privacy: "Kebijakan privasi"},
  it: {login: "Accedi", localSave: "I progressi vengono salvati solo in questo browser.", privacy: "Informativa sulla privacy"},
  nl: {login: "Inloggen", localSave: "Voortgang wordt alleen in deze browser opgeslagen.", privacy: "Privacybeleid"},
  pl: {login: "Zaloguj się", localSave: "Postępy są zapisywane tylko w tej przeglądarce.", privacy: "Polityka prywatności"},
  vi: {login: "Đăng nhập", localSave: "Tiến trình chỉ được lưu trong trình duyệt này.", privacy: "Chính sách quyền riêng tư"},
};

export const kongregateCopy = (locale: YouTubeLocale) => copy[locale];
