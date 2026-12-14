import type {YouTubeLocale} from "../../../../../src/gameplay/local/types";
/** The platform supplies the consent form; this is the native settings entry. */
export const privacyOptionsLabel: Readonly<Record<YouTubeLocale, string>> = {
  en: "Ad privacy choices", es: "Privacidad de los anuncios", fr: "Confidentialité des annonces",
  de: "Datenschutz für Werbung", it: "Privacy degli annunci", pt: "Privacidade dos anúncios",
  ru: "Конфиденциальность рекламы", ja: "広告のプライバシー設定", ko: "광고 개인정보 설정",
  pl: "Prywatność reklam", nl: "Advertentieprivacy", vi: "Quyền riêng tư quảng cáo", tr: "Reklam gizliliği",
  id: "Privasi iklan", hi: "विज्ञापन गोपनीयता", ar: "خصوصية الإعلانات",
};
export const adRecoveryCopy: Readonly<Record<YouTubeLocale, {message: string; close: string}>> = {
  en: {message: "The ad could not close safely. Close and reopen Riddle Quest to continue. Your saved progress is kept.", close: "Close Riddle Quest"},
  es: {message: "El anuncio no se pudo cerrar con seguridad. Cierra y vuelve a abrir Riddle Quest. Se conserva tu progreso guardado.", close: "Cerrar Riddle Quest"},
  fr: {message: "L’annonce n’a pas pu se fermer correctement. Fermez puis rouvrez Riddle Quest. Votre progression enregistrée est conservée.", close: "Fermer Riddle Quest"},
  de: {message: "Die Werbung konnte nicht sicher geschlossen werden. Schließe Riddle Quest und öffne es erneut. Dein gespeicherter Fortschritt bleibt erhalten.", close: "Riddle Quest schließen"},
  it: {message: "L’annuncio non si è chiuso correttamente. Chiudi e riapri Riddle Quest. I progressi salvati vengono mantenuti.", close: "Chiudi Riddle Quest"},
  pt: {message: "O anúncio não pôde fechar com segurança. Feche e reabra Riddle Quest. O progresso guardado será mantido.", close: "Fechar Riddle Quest"},
  ru: {message: "Не удалось безопасно закрыть рекламу. Закройте и снова откройте Riddle Quest. Сохранённый прогресс останется.", close: "Закрыть Riddle Quest"},
  ja: {message: "広告を安全に閉じられませんでした。Riddle Questを閉じて開き直してください。保存済みの進行状況は保持されます。", close: "Riddle Questを閉じる"},
  ko: {message: "광고를 안전하게 닫지 못했습니다. Riddle Quest를 닫았다가 다시 여세요. 저장된 진행 상황은 유지됩니다.", close: "Riddle Quest 닫기"},
  pl: {message: "Nie można bezpiecznie zamknąć reklamy. Zamknij i otwórz ponownie Riddle Quest. Zapisany postęp pozostanie.", close: "Zamknij Riddle Quest"},
  nl: {message: "De advertentie kon niet veilig sluiten. Sluit Riddle Quest en open het opnieuw. Je opgeslagen voortgang blijft behouden.", close: "Riddle Quest sluiten"},
  tr: {message: "Reklam güvenli şekilde kapatılamadı. Riddle Quest’i kapatıp yeniden açın. Kaydedilen ilerlemeniz korunur.", close: "Riddle Quest’i kapat"},
  vi: {message: "Không thể đóng quảng cáo an toàn. Hãy đóng rồi mở lại Riddle Quest. Tiến trình đã lưu được giữ nguyên.", close: "Đóng Riddle Quest"},
  id: {message: "Iklan tidak dapat ditutup dengan aman. Tutup dan buka kembali Riddle Quest. Kemajuan tersimpan tetap terjaga.", close: "Tutup Riddle Quest"},
  hi: {message: "विज्ञापन सुरक्षित रूप से बंद नहीं हुआ। Riddle Quest बंद करके फिर खोलें। आपकी सहेजी गई प्रगति बनी रहेगी।", close: "Riddle Quest बंद करें"},
  ar: {message: "تعذر إغلاق الإعلان بأمان. أغلق Riddle Quest ثم افتحه مجددًا. سيبقى تقدمك المحفوظ.", close: "إغلاق Riddle Quest"},
};
/** Opt-in rewarded continue offered beside the coin continue after the last attempt. */
export const watchAdToContinueLabel: Readonly<Record<YouTubeLocale, string>> = {
  en: "Watch an ad to continue", es: "Ver un anuncio para continuar", fr: "Regarder une annonce pour continuer",
  de: "Werbung ansehen und weiterspielen", it: "Guarda un annuncio per continuare", pt: "Ver um anúncio para continuar",
  ru: "Посмотреть рекламу и продолжить", ja: "広告を見て続ける", ko: "광고 보고 계속하기",
  pl: "Obejrzyj reklamę, aby kontynuować", nl: "Bekijk een advertentie om door te gaan", vi: "Xem quảng cáo để tiếp tục",
  tr: "Devam etmek için reklam izle", id: "Tonton iklan untuk lanjut", hi: "जारी रखने के लिए विज्ञापन देखें",
  ar: "شاهد إعلانًا للمتابعة",
};
