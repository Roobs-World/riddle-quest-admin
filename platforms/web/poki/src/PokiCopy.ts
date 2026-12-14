import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
const copy: Record<YouTubeLocale, Readonly<{login: string; memory: string; reward: string; share: string; copy: string}>> = {
  en: {login:"Log in to Poki", memory:"Progress will be lost when you leave: browser storage is unavailable.", reward:"🎬 Watch an ad for a hint", share:"Share today's puzzle", copy:"Copy link"},
  es: {login:"Iniciar sesión en Poki", memory:"El progreso se perderá al salir: el almacenamiento del navegador no está disponible.", reward:"🎬 Ver un anuncio para obtener una pista", share:"Compartir el acertijo de hoy", copy:"Copiar enlace"},
  pt: {login:"Entrar no Poki", memory:"O progresso será perdido ao sair: o armazenamento do navegador está indisponível.", reward:"🎬 Ver anúncio para receber uma dica", share:"Compartilhar o enigma de hoje", copy:"Copiar link"},
  fr: {login:"Se connecter à Poki", memory:"La progression sera perdue en quittant : le stockage du navigateur est indisponible.", reward:"🎬 Regarder une publicité pour un indice", share:"Partager l’énigme du jour", copy:"Copier le lien"},
  de: {login:"Bei Poki anmelden", memory:"Beim Verlassen geht der Fortschritt verloren: Browserspeicher ist nicht verfügbar.", reward:"🎬 Werbung für einen Hinweis ansehen", share:"Das heutige Rätsel teilen", copy:"Link kopieren"},
  ja: {login:"Pokiにログイン", memory:"ブラウザーの保存機能が使えないため、終了すると進行状況が失われます。", reward:"🎬 広告を見てヒントを得る", share:"今日のなぞなぞを共有", copy:"リンクをコピー"},
  ko: {login:"Poki에 로그인", memory:"브라우저 저장소를 사용할 수 없어 종료하면 진행 상황이 사라집니다.", reward:"🎬 광고를 보고 힌트 받기", share:"오늘의 수수께끼 공유", copy:"링크 복사"},
  hi: {login:"Poki में लॉग इन करें", memory:"ब्राउज़र स्टोरेज उपलब्ध नहीं है। बाहर निकलने पर प्रगति खो जाएगी।", reward:"🎬 संकेत के लिए विज्ञापन देखें", share:"आज की पहेली साझा करें", copy:"लिंक कॉपी करें"},
  ru: {login:"Войти в Poki", memory:"При выходе прогресс будет потерян: хранилище браузера недоступно.", reward:"🎬 Посмотреть рекламу за подсказку", share:"Поделиться загадкой дня", copy:"Скопировать ссылку"},
  tr: {login:"Poki'ye giriş yap", memory:"Tarayıcı depolaması kullanılamıyor; çıkınca ilerlemeniz kaybolacak.", reward:"🎬 İpucu için reklam izle", share:"Bugünün bilmecesini paylaş", copy:"Bağlantıyı kopyala"},
  ar: {login:"تسجيل الدخول إلى Poki", memory:"سيُفقد التقدم عند المغادرة لأن مساحة تخزين المتصفح غير متاحة.", reward:"🎬 شاهد إعلانًا للحصول على تلميح", share:"مشاركة لغز اليوم", copy:"نسخ الرابط"},
  id: {login:"Masuk ke Poki", memory:"Progres akan hilang saat keluar karena penyimpanan browser tidak tersedia.", reward:"🎬 Tonton iklan untuk petunjuk", share:"Bagikan teka-teki hari ini", copy:"Salin tautan"},
  it: {login:"Accedi a Poki", memory:"I progressi andranno persi all’uscita: lo spazio del browser non è disponibile.", reward:"🎬 Guarda un annuncio per un indizio", share:"Condividi l’enigma di oggi", copy:"Copia link"},
  nl: {login:"Inloggen bij Poki", memory:"Je voortgang gaat bij het afsluiten verloren: browseropslag is niet beschikbaar.", reward:"🎬 Bekijk een advertentie voor een hint", share:"Deel de puzzel van vandaag", copy:"Link kopiëren"},
  pl: {login:"Zaloguj się do Poki", memory:"Postęp zostanie utracony po wyjściu: pamięć przeglądarki jest niedostępna.", reward:"🎬 Obejrzyj reklamę, aby dostać wskazówkę", share:"Udostępnij dzisiejszą zagadkę", copy:"Kopiuj link"},
  vi: {login:"Đăng nhập Poki", memory:"Tiến trình sẽ mất khi thoát vì bộ nhớ trình duyệt không khả dụng.", reward:"🎬 Xem quảng cáo để nhận gợi ý", share:"Chia sẻ câu đố hôm nay", copy:"Sao chép liên kết"},
};
export const pokiCopy = (locale: YouTubeLocale) => copy[locale];
