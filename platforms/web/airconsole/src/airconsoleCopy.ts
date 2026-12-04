import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
const copy: Record<YouTubeLocale, readonly [string, string, string, string]> = {
 en: ["Connect your phone to AirConsole to play.", "Waiting: the master controller controls this game.", "Progress belongs to the master controller's AirConsole player.", "Use your phone to choose an action."],
 ar: ["وصّل هاتفك بـ AirConsole للعب.", "انتظر: وحدة التحكم الرئيسية تتحكم في اللعبة.", "التقدم يخص لاعب AirConsole لوحدة التحكم الرئيسية.", "استخدم هاتفك لاختيار إجراء."],
 de: ["Verbinde dein Handy mit AirConsole, um zu spielen.", "Bitte warten: Der Hauptcontroller steuert dieses Spiel.", "Der Fortschritt gehört zum AirConsole-Spieler des Hauptcontrollers.", "Wähle eine Aktion auf deinem Handy."],
 es: ["Conecta tu teléfono a AirConsole para jugar.", "Espera: el mando principal controla el juego.", "El progreso pertenece al jugador de AirConsole del mando principal.", "Elige una acción en tu teléfono."],
 fr: ["Connectez votre téléphone à AirConsole pour jouer.", "Patientez : la manette principale contrôle le jeu.", "La progression appartient au joueur AirConsole de la manette principale.", "Choisissez une action sur votre téléphone."],
 hi: ["खेलने के लिए अपना फ़ोन AirConsole से जोड़ें।", "प्रतीक्षा करें: मुख्य नियंत्रक खेल को नियंत्रित करता है।", "प्रगति मुख्य नियंत्रक के AirConsole खिलाड़ी की है।", "अपने फ़ोन पर कोई क्रिया चुनें।"],
 id: ["Hubungkan ponsel ke AirConsole untuk bermain.", "Tunggu: pengendali utama mengendalikan permainan.", "Progres milik pemain AirConsole pada pengendali utama.", "Pilih tindakan pada ponsel Anda."],
 it: ["Collega il telefono ad AirConsole per giocare.", "Attendi: il controller principale controlla il gioco.", "I progressi appartengono al giocatore AirConsole del controller principale.", "Scegli un'azione sul telefono."],
 ja: ["スマートフォンをAirConsoleに接続してください。", "待機中：メインコントローラーがゲームを操作します。", "進行状況はメインコントローラーのAirConsoleプレイヤーに保存されます。", "スマートフォンで操作を選んでください。"],
 ko: ["휴대전화를 AirConsole에 연결하세요.", "대기 중: 주 컨트롤러가 게임을 조작합니다.", "진행 상황은 주 컨트롤러의 AirConsole 플레이어에게 저장됩니다.", "휴대전화에서 동작을 선택하세요."],
 nl: ["Verbind je telefoon met AirConsole om te spelen.", "Even wachten: de hoofdcontroller bestuurt het spel.", "De voortgang hoort bij de AirConsole-speler van de hoofdcontroller.", "Kies een actie op je telefoon."],
 pl: ["Połącz telefon z AirConsole, aby grać.", "Czekaj: główny kontroler steruje grą.", "Postęp należy do gracza AirConsole głównego kontrolera.", "Wybierz działanie na telefonie."],
 pt: ["Ligue o telefone ao AirConsole para jogar.", "Aguarde: o comando principal controla o jogo.", "O progresso pertence ao jogador AirConsole do comando principal.", "Escolha uma ação no telefone."],
 ru: ["Подключите телефон к AirConsole, чтобы играть.", "Подождите: игрой управляет главный контроллер.", "Прогресс принадлежит игроку AirConsole главного контроллера.", "Выберите действие на телефоне."],
 tr: ["Oynamak için telefonunuzu AirConsole'a bağlayın.", "Bekleyin: oyunu ana kumanda yönetiyor.", "İlerleme ana kumandanın AirConsole oyuncusuna aittir.", "Telefonunuzdan bir eylem seçin."],
 vi: ["Kết nối điện thoại với AirConsole để chơi.", "Vui lòng đợi: bộ điều khiển chính điều khiển trò chơi.", "Tiến trình thuộc về người chơi AirConsole của bộ điều khiển chính.", "Chọn thao tác trên điện thoại."],
};
export const airconsoleCopy = (locale: YouTubeLocale) => {
 const [connect, waiting, savedOwner, controls] = copy[locale]; return {connect, waiting, savedOwner, controls};
};
