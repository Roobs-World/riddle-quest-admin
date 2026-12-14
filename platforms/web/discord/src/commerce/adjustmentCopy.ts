import type {Locale} from "../../../../../src/localization/browser/i18n";
const copy: Record<Locale, string> = {
  en: "A reversed purchase left {coins} coins to recover. Shop amounts show the coins you receive after that adjustment.",
  es: "Una compra anulada dejó {coins} monedas por recuperar. La tienda muestra las monedas que recibirás después del ajuste.",
  pt: "Uma compra estornada deixou {coins} moedas a recuperar. A loja mostra as moedas que receberá após o ajuste.",
  fr: "Un achat annulé laisse {coins} pièces à récupérer. La boutique affiche les pièces reçues après cet ajustement.",
  de: "Nach einem rückgängig gemachten Kauf sind {coins} Münzen auszugleichen. Der Shop zeigt die Münzen nach diesem Abzug.",
  ja: "取り消された購入により、{coins}コインの調整が必要です。ショップには調整後に受け取るコイン数を表示しています。",
  ko: "취소된 구매로 {coins}코인을 회수해야 합니다. 상점에는 조정 후 받을 코인 수가 표시됩니다.",
  hi: "वापस की गई खरीद से {coins} सिक्कों का समायोजन बाकी है। दुकान में समायोजन के बाद मिलने वाले सिक्के दिखते हैं।",
  ru: "После отменённой покупки нужно вернуть {coins} монет. В магазине указано количество монет после этого вычета.",
  tr: "İptal edilen bir alışverişten {coins} jeton geri alınacak. Mağaza, bu düzeltmeden sonra alacağınız jetonları gösterir.",
  ar: "بقي {coins} من العملات لاستردادها بعد إلغاء عملية شراء. يعرض المتجر العملات التي ستحصل عليها بعد هذا التعديل.",
  id: "Pembelian yang dibatalkan menyisakan {coins} koin untuk dipulihkan. Toko menampilkan koin yang diterima setelah penyesuaian.",
  it: "Un acquisto annullato lascia {coins} monete da recuperare. Il negozio mostra le monete ricevute dopo la rettifica.",
  nl: "Na een teruggedraaide aankoop moeten {coins} munten worden verrekend. De winkel toont hoeveel munten je daarna ontvangt.",
  pl: "Po cofnięciu zakupu trzeba odzyskać {coins} monet. Sklep pokazuje liczbę monet otrzymanych po tym rozliczeniu.",
  vi: "Một giao dịch bị đảo ngược còn {coins} xu cần thu hồi. Cửa hàng hiển thị số xu bạn nhận sau điều chỉnh này.",
};
export const discordAdjustmentCopy = (locale: Locale, coins: number) => copy[locale].replace("{coins}", coins.toLocaleString(locale));
