import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";

/** Provider-only account and storage copy for every bundled game language. */
const copy: Record<YouTubeLocale, Readonly<{login: string; saveNotice: string; privacy: string}>> = {
  en: {login: "Log in", saveNotice: "Playgama manages progress storage and synchronization.", privacy: "Privacy policy"},
  es: {login: "Iniciar sesión", saveNotice: "Playgama gestiona el almacenamiento y la sincronización del progreso.", privacy: "Política de privacidad"},
  pt: {login: "Entrar", saveNotice: "O Playgama gerencia o armazenamento e a sincronização do progresso.", privacy: "Política de privacidade"},
  fr: {login: "Se connecter", saveNotice: "Playgama gère le stockage et la synchronisation de la progression.", privacy: "Politique de confidentialité"},
  de: {login: "Anmelden", saveNotice: "Playgama verwaltet die Speicherung und Synchronisierung des Fortschritts.", privacy: "Datenschutzerklärung"},
  ja: {login: "ログイン", saveNotice: "進行状況の保存と同期はPlaygamaが管理します。", privacy: "プライバシーポリシー"},
  ko: {login: "로그인", saveNotice: "진행 상황의 저장과 동기화는 Playgama에서 관리합니다.", privacy: "개인정보 처리방침"},
  hi: {login: "लॉग इन करें", saveNotice: "प्रगति का भंडारण और सिंक्रनाइज़ेशन Playgama प्रबंधित करता है।", privacy: "गोपनीयता नीति"},
  ru: {login: "Войти", saveNotice: "Playgama управляет хранением и синхронизацией прогресса.", privacy: "Политика конфиденциальности"},
  tr: {login: "Giriş yap", saveNotice: "İlerlemenin depolanmasını ve eşitlenmesini Playgama yönetir.", privacy: "Gizlilik politikası"},
  ar: {login: "تسجيل الدخول", saveNotice: "تدير Playgama تخزين التقدم ومزامنته.", privacy: "سياسة الخصوصية"},
  id: {login: "Masuk", saveNotice: "Playgama mengelola penyimpanan dan sinkronisasi progres.", privacy: "Kebijakan privasi"},
  it: {login: "Accedi", saveNotice: "Playgama gestisce il salvataggio e la sincronizzazione dei progressi.", privacy: "Informativa sulla privacy"},
  nl: {login: "Inloggen", saveNotice: "Playgama beheert het opslaan en synchroniseren van de voortgang.", privacy: "Privacybeleid"},
  pl: {login: "Zaloguj się", saveNotice: "Playgama zarządza zapisem i synchronizacją postępów.", privacy: "Polityka prywatności"},
  vi: {login: "Đăng nhập", saveNotice: "Playgama quản lý việc lưu trữ và đồng bộ hóa tiến trình.", privacy: "Chính sách quyền riêng tư"},
};

export const playgamaCopy = (locale: YouTubeLocale) => copy[locale];
