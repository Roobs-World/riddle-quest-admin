import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";

/** Retain unique order tombstones so old webhook replays cannot fund a new account generation. */
export async function anonymizeCrazyGamesCommerce(uid: string): Promise<void> {
  const db = admin.firestore();
  for (const collection of ["crazyGamesCommerceOrders", "crazyGamesCommerceReceipts", "crazyGamesCommerceCheckouts"]) {
    for (;;) {
      const page = await db.collection(collection).where("ownerUid", "==", uid).limit(300).get();
      if (page.empty) break;
      const batch = db.batch();
      for (const document of page.docs) {
        if (collection === "crazyGamesCommerceCheckouts") batch.delete(document.ref);
        else batch.update(document.ref, {ownerUid: null, accountGeneration: 0, status: "deleted"});
      }
      await batch.commit();
    }
  }
  await db.collection("crazyGamesCommerceAccounts").doc(uid).delete();
}
