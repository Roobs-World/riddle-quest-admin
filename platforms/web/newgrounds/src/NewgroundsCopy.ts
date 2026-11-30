import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";

/** Provider-only account and storage copy for every bundled game language. */
const copy: Record<YouTubeLocale, Readonly<{login: string; localSave: string; privacy: string; logout: string; cloudSave: string}>> = {
  en: {logout: "Log out", cloudSave: "Progress is saved to your Newgrounds account.", login: "Log in", localSave: "Progress is saved only in this browser.", privacy: "Privacy policy"},
  es: {logout: "Cerrar sesión", cloudSave: "El progreso se guarda en tu cuenta de Newgrounds.", login: "Iniciar sesión", localSave: "El progreso se guarda solo en este navegador.", privacy: "Política de privacidad"},
  pt: {logout: "Sair", cloudSave: "O progresso é salvo na sua conta do Newgrounds.", login: "Entrar", localSave: "O progresso é salvo apenas neste navegador.", privacy: "Política de privacidade"},
  fr: {logout: "Se déconnecter", cloudSave: "La progression est enregistrée sur votre compte Newgrounds.", login: "Se connecter", localSave: "La progression est enregistrée uniquement dans ce navigateur.", privacy: "Politique de confidentialité"},
  de: {logout: "Abmelden", cloudSave: "Der Fortschritt wird in deinem Newgrounds-Konto gespeichert.", login: "Anmelden", localSave: "Der Fortschritt wird nur in diesem Browser gespeichert.", privacy: "Datenschutzerklärung"},
  ja: {logout: "ログアウト", cloudSave: "進行状況はNewgroundsアカウントに保存されます。", login: "ログイン", localSave: "進行状況はこのブラウザにのみ保存されます。", privacy: "プライバシーポリシー"},
  ko: {logout: "로그아웃", cloudSave: "진행 상황은 Newgrounds 계정에 저장됩니다.", login: "로그인", localSave: "진행 상황은 이 브라우저에만 저장됩니다.", privacy: "개인정보 처리방침"},
  hi: {logout: "लॉग आउट करें", cloudSave: "प्रगति आपके Newgrounds खाते में सहेजी जाती है।", login: "लॉग इन करें", localSave: "प्रगति केवल इस ब्राउज़र में सहेजी जाती है।", privacy: "गोपनीयता नीति"},
  ru: {logout: "Выйти", cloudSave: "Прогресс сохраняется в вашем аккаунте Newgrounds.", login: "Войти", localSave: "Прогресс сохраняется только в этом браузере.", privacy: "Политика конфиденциальности"},
  tr: {logout: "Çıkış yap", cloudSave: "İlerleme Newgrounds hesabınıza kaydedilir.", login: "Giriş yap", localSave: "İlerleme yalnızca bu tarayıcıda kaydedilir.", privacy: "Gizlilik politikası"},
  ar: {logout: "تسجيل الخروج", cloudSave: "يُحفظ التقدم في حسابك على Newgrounds.", login: "تسجيل الدخول", localSave: "يُحفظ التقدم في هذا المتصفح فقط.", privacy: "سياسة الخصوصية"},
  id: {logout: "Keluar", cloudSave: "Progres disimpan ke akun Newgrounds Anda.", login: "Masuk", localSave: "Progres hanya disimpan di browser ini.", privacy: "Kebijakan privasi"},
  it: {logout: "Esci", cloudSave: "I progressi vengono salvati nel tuo account Newgrounds.", login: "Accedi", localSave: "I progressi vengono salvati solo in questo browser.", privacy: "Informativa sulla privacy"},
  nl: {logout: "Uitloggen", cloudSave: "Voortgang wordt opgeslagen in je Newgrounds-account.", login: "Inloggen", localSave: "Voortgang wordt alleen in deze browser opgeslagen.", privacy: "Privacybeleid"},
  pl: {logout: "Wyloguj się", cloudSave: "Postępy są zapisywane na twoim koncie Newgrounds.", login: "Zaloguj się", localSave: "Postępy są zapisywane tylko w tej przeglądarce.", privacy: "Polityka prywatności"},
  vi: {logout: "Đăng xuất", cloudSave: "Tiến trình được lưu vào tài khoản Newgrounds của bạn.", login: "Đăng nhập", localSave: "Tiến trình chỉ được lưu trong trình duyệt này.", privacy: "Chính sách quyền riêng tư"},
};

export const newgroundsCopy = (locale: YouTubeLocale) => copy[locale];
