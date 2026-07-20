import {test, expect} from "@playwright/test";
import {
  TIMELINE_USERNAMES_ELEMENTS_LOCATOR,
  loginAsSample,
  waitForLocatorToHaveMatches,
} from "./test-utils.mjs";

test.describe("Rebloom", () => {
  test("re-bloomming a followed user's post shows it on your own profile, clearly flagged as a rebloom", async ({
    page,
  }) => {
    // Given I am logged in as sample, who already follows JustSomeGuy
    await loginAsSample(page);
    await waitForLocatorToHaveMatches(page, TIMELINE_USERNAMES_ELEMENTS_LOCATOR);

    // When I re-bloom JustSomeGuy's post from my home timeline
    const justSomeGuysBloom = page
      .locator("[data-bloom]", {hasText: "JustSomeGuy"})
      .first();
    await justSomeGuysBloom.locator("[data-action='rebloom']").click();

    // Then it appears on my own profile
    await page.goto("/#/profile/sample");
    const rebloomedEntry = page.locator("[data-bloom]", {
      hasText: "Rebloomed by sample",
    });
    await expect(rebloomedEntry).toBeVisible();

    // And it's clear this was originally posted by JustSomeGuy, not sample
    await expect(rebloomedEntry.locator("[data-username]")).toHaveText(
      "JustSomeGuy"
    );

    // And the original bloom now shows a re-bloom count
    await expect(
      justSomeGuysBloom.locator("[data-rebloom-count]")
    ).toBeVisible();
    await expect(
      justSomeGuysBloom.locator("[data-rebloom-count]")
    ).toContainText("1 rebloom");
  });
});
