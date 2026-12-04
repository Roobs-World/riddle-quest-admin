import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
type Copy = {saveNotice: string; share: string; launch: string};
const copy: Record<YouTubeLocale, Copy> = {
  en: {saveNotice: "Progress is saved only on this device, not to your Zoom account.", share: "Share game screen", launch: "Open Riddle Quest in Zoom, then retry."},
  ar: {saveNotice: "يُحفظ التقدم على هذا الجهاز فقط، وليس في حساب Zoom.", share: "مشاركة شاشة اللعبة", launch: "افتح Riddle Quest في Zoom، ثم أعد المحاولة."},
  de: {saveNotice: "Der Fortschritt wird nur auf diesem Gerät gespeichert, nicht in deinem Zoom-Konto.", share: "Spielbildschirm teilen", launch: "Öffne Riddle Quest in Zoom und versuche es erneut."},
  es: {saveNotice: "El progreso se guarda solo en este dispositivo, no en tu cuenta de Zoom.", share: "Compartir pantalla del juego", launch: "Abre Riddle Quest en Zoom y vuelve a intentarlo."},
  fr: {saveNotice: "La progression est enregistrée uniquement sur cet appareil, pas sur votre compte Zoom.", share: "Partager l’écran du jeu", launch: "Ouvrez Riddle Quest dans Zoom, puis réessayez."},
  hi: {saveNotice: "प्रगति केवल इस डिवाइस पर सहेजी जाती है, आपके Zoom खाते में नहीं।", share: "गेम की स्क्रीन साझा करें", launch: "Zoom में Riddle Quest खोलें, फिर दोबारा कोशिश करें।"},
  id: {saveNotice: "Progres hanya disimpan di perangkat ini, bukan di akun Zoom Anda.", share: "Bagikan layar permainan", launch: "Buka Riddle Quest di Zoom, lalu coba lagi."},
  it: {saveNotice: "I progressi vengono salvati solo su questo dispositivo, non sul tuo account Zoom.", share: "Condividi la schermata di gioco", launch: "Apri Riddle Quest in Zoom, poi riprova."},
  ja: {saveNotice: "進行状況はこの端末にのみ保存され、Zoomアカウントには保存されません。", share: "ゲーム画面を共有", launch: "ZoomでRiddle Questを開いて、もう一度お試しください。"},
  ko: {saveNotice: "진행 상황은 이 기기에만 저장되며 Zoom 계정에는 저장되지 않습니다.", share: "게임 화면 공유", launch: "Zoom에서 Riddle Quest를 연 후 다시 시도하세요."},
  nl: {saveNotice: "Voortgang wordt alleen op dit apparaat opgeslagen, niet in je Zoom-account.", share: "Spelscherm delen", launch: "Open Riddle Quest in Zoom en probeer het opnieuw."},
  pl: {saveNotice: "Postęp jest zapisywany tylko na tym urządzeniu, a nie na koncie Zoom.", share: "Udostępnij ekran gry", launch: "Otwórz Riddle Quest w Zoom i spróbuj ponownie."},
  pt: {saveNotice: "O progresso é guardado apenas neste dispositivo, não na sua conta Zoom.", share: "Partilhar o ecrã do jogo", launch: "Abra Riddle Quest no Zoom e tente novamente."},
  ru: {saveNotice: "Прогресс сохраняется только на этом устройстве, а не в вашей учётной записи Zoom.", share: "Поделиться экраном игры", launch: "Откройте Riddle Quest в Zoom и повторите попытку."},
  tr: {saveNotice: "İlerleme Zoom hesabınıza değil, yalnızca bu cihaza kaydedilir.", share: "Oyun ekranını paylaş", launch: "Riddle Quest’i Zoom’da açıp tekrar deneyin."},
  vi: {saveNotice: "Tiến trình chỉ được lưu trên thiết bị này, không phải tài khoản Zoom của bạn.", share: "Chia sẻ màn hình trò chơi", launch: "Mở Riddle Quest trong Zoom rồi thử lại."},
};
export const zoomCopy = (locale: YouTubeLocale) => copy[locale];
