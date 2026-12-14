import {ShopModalPage as SharedShop, type ShopModalPageProps} from "../../../../src/commerce/components/ShopModalPage";

/** Shows the server's net-coin and tax disclosure before the player accepts Checkout. */
export function ShopModalPage(props: ShopModalPageProps) {
  return <SharedShop {...props} showConsumableDescriptions />;
}
