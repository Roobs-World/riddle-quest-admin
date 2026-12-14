export function requiredDeploymentContracts(config) {
  if (typeof config.permissions?.payments !== "boolean") throw new Error("Publication requires an explicit payments deployment capability");
  const payments = config.permissions.payments;
  const notifications = config.permissions?.notifications === true || /notification/iu.test(JSON.stringify(config.triggers ?? {}));
  const requiredTypes = ["auth", "post-entry", ...(config.permissions?.realtime === true ? ["realtime"] : []),
    ...(payments ? ["payment", "refund"] : []), ...(notifications ? ["notification"] : [])];
  const notApplicable = {
    ...(!payments ? {payment: "disabled-by-devvit-manifest", refund: "disabled-by-devvit-manifest"} : {}),
    ...(!notifications ? {notification: "no-notification-permission-or-trigger"} : {}),
  };
  return {payments, requiredTypes, notApplicable};
}
