import {expect} from "@jest/globals";
import type {Page} from "@playwright/test";

/** Retired multiplayer panels must not open new native UI or create a private seat. */
export async function verifySocialAdmission(page: Page, origin: string): Promise<void> {
  await page.context().route("**/*", route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort("blockedbyclient"));
  await page.addInitScript(() => {
    const sdk = window.FBInstant!;
    const supported = sdk.getSupportedAPIs.bind(sdk);
    sdk.getSupportedAPIs = () => [...supported(), "checkCanPlayerMatchAsync", "loadBannerAdAsync", "hideBannerAdAsync"];
    // The real banner adapter installs asynchronous native-dialog preparation even while hidden.
    sdk.loadBannerAdAsync = async () => {};
    sdk.hideBannerAdAsync = async () => {};
    sdk.checkCanPlayerMatchAsync = () => {
      if (!Reflect.get(window, "__holdMatchEligibility")) return Promise.resolve(true);
      return new Promise<boolean>(resolve => Reflect.set(window, "__releaseMatchEligibility", resolve));
    };
  });
  await page.goto(`${origin}/?harness=race&native-room=on`);
  await page.locator(".game-bottom-navigation").waitFor({timeout: 15_000});
  const onboarding = page.locator(".onboarding-card .play-primary");
  await onboarding.waitFor();
  await onboarding.click();
  await page.locator(".onboarding-clues").waitFor();
  await onboarding.click();
  await onboarding.waitFor({state: "detached"});
  for (const id of ["gameHint", "submitAnswer", "gameSkip", "gameMultiplayer"]) {
    const tip = page.locator(`.tooltip-backdrop[data-tooltip-id="${id}"]`);
    await tip.waitFor(); await tip.locator("button").click();
  }
  await page.locator(".tooltip-backdrop").waitFor({state: "detached"});

  for (const retirement of ["close", "tab"] as const) {
    await page.locator(".multiplayer-navigation-action").click();
    await page.getByRole("tab", {name: "Activité", exact: true}).click();
    const match = page.getByRole("button", {name: "Trouver un adversaire", exact: true});
    await match.and(page.locator(":enabled")).waitFor();
    await page.evaluate(() => {
      Reflect.set(window, "__holdMatchEligibility", true);
      Reflect.deleteProperty(window, "__releaseMatchEligibility");
      Reflect.deleteProperty(window, "__matchPlayerRequest");
    });
    await match.click();
    await page.waitForFunction(() => typeof Reflect.get(window, "__releaseMatchEligibility") === "function");
    if (retirement === "close") await page.locator(".race-close").click();
    else await page.getByRole("tab").first().click();
    await page.evaluate(async () => {
      Reflect.set(window, "__holdMatchEligibility", false);
      Reflect.get(window, "__releaseMatchEligibility")(true);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    });
    expect(await page.evaluate(() => Reflect.get(window, "__matchPlayerRequest"))).toBeUndefined();
    if (retirement === "close") await page.locator(".multiplayer-navigation-action").click();
    await page.getByRole("tab", {name: "Activité", exact: true}).click();
    await match.and(page.locator(":enabled")).waitFor();
    await page.evaluate(() => {
      Reflect.set(window, "__holdMatchEligibility", true);
      Reflect.deleteProperty(window, "__releaseMatchEligibility");
    });
    await match.click();
    await page.waitForFunction(() => typeof Reflect.get(window, "__releaseMatchEligibility") === "function");
    // Reselecting the current tab does not retire its still-active request.
    await page.getByRole("tab", {name: "Activité", exact: true}).click();
    await page.evaluate(() => {
      Reflect.set(window, "__holdMatchEligibility", false);
      Reflect.get(window, "__releaseMatchEligibility")(true);
    });
    await page.waitForFunction(() => Reflect.get(window, "__matchPlayerRequest")?.tag === "race10_v1_fr");
    expect(await page.getByRole("alert").count()).toBe(0);
    await page.locator(".race-close").click();
  }

  const privateJoins: unknown[] = [];
  await page.route("**/joinLiveRace", route => {
    privateJoins.push(route.request().postDataJSON().data);
    return route.fulfill({status: 503, contentType: "application/json", body: JSON.stringify({error: "unexpected-private-seat"})});
  });
  for (const retirement of ["close", "tab"] as const) {
    await page.locator(".multiplayer-navigation-action").click();
    const choose = page.locator(".live-race-context-challenge");
    await choose.and(page.locator(":enabled")).waitFor();
    const before = await page.evaluate(() => Reflect.get(window, "__contextDialogCalls"));
    // Retire through real UI handlers before the asynchronous banner guard admits the chooser.
    await choose.evaluate((button: HTMLElement, retirement) => {
      button.click();
      const next = retirement === "close" ? document.querySelector<HTMLElement>(".race-close")
        : document.querySelectorAll<HTMLElement>('[role="tab"]')[1];
      if (!next) throw new Error("Missing retirement control");
      next.click();
    }, retirement);
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await page.evaluate(() => Reflect.get(window, "__contextDialogCalls"))).toBe(before);
    expect(privateJoins).toEqual([]);
    if (retirement === "tab") await page.locator(".race-close").click();
  }
  await page.locator(".multiplayer-navigation-action").click();
  const choose = page.locator(".live-race-context-challenge");
  await choose.and(page.locator(":enabled")).waitFor();
  const before = await page.evaluate(() => Reflect.get(window, "__contextDialogCalls"));
  await choose.click();
  await page.waitForFunction(count => Reflect.get(window, "__contextDialogCalls") === count + 1, before);
  await page.locator(".race-close").click();
  await page.evaluate(() => Reflect.get(window, "__finishContextDialog")(true));
  await page.waitForFunction(() => Reflect.get(window, "__contextMembershipRequest")?.contextId === "context-new");
  await page.locator(".multiplayer-navigation-action").click();
  await page.getByRole("tab", {name: "Activité", exact: true}).click();
  await page.waitForFunction(() => document.querySelector(".race-context-board")?.textContent?.includes("0:02.0"));
  expect(privateJoins).toEqual([]);
  expect(await page.getByRole("alert").count()).toBe(0);
  await page.locator(".race-close").click();
}
