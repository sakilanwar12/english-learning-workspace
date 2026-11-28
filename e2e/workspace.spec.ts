import { expect, test, type Page } from "@playwright/test";

const learnerEmail = process.env.SEED_USER_EMAIL || "learner@lingua.local";
const learnerPassword = process.env.SEED_USER_PASSWORD || "Learner@12345";
const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@lingua.local";
const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL("**/dashboard");
}

async function deleteTestWords(page: Page, word: string) {
  const response = await page.request.get(
    `/api/v1/vocabulary?search=${encodeURIComponent(word)}&limit=20`,
  );
  if (!response.ok()) return;
  const payload = (await response.json()) as {
    data: Array<{ _id: string; word: string }>;
  };
  for (const item of payload.data.filter((entry) => entry.word === word)) {
    await page.request.delete(`/api/v1/vocabulary/${item._id}`, {
      headers: { Origin: "http://localhost:3100" },
    });
  }
}

test.describe("learner workspace", () => {
  test("signs in, adds a word, reviews it, and deletes it", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const word = `pwbrowser${Date.now().toString().slice(-7)}`;

    await signIn(page, learnerEmail, learnerPassword);
    await expect(page.getByText("My vocabulary").first()).toBeVisible();
    await expect(page.getByText("Recent activity")).toBeVisible();

    await page
      .getByRole("link", { name: "My Vocabulary", exact: true })
      .first()
      .click();
    await page.waitForURL("**/vocabulary");
    await expect(page.getByRole("heading", { name: "My Vocabulary" })).toBeVisible();

    await page.getByRole("button", { name: /add word/i }).first().click();
    await expect(page.getByText("Add a new word")).toBeVisible();
    await page.getByPlaceholder("e.g. serendipity").fill(word);
    await page.getByPlaceholder("What does this word mean?").fill(
      "a temporary browser test entry",
    );
    await page.getByRole("button", { name: /save word/i }).click();
    await expect(page.getByText("Word saved")).toBeVisible();

    try {
      await expect(
        page.getByPlaceholder("Search words, meanings, notes or tags..."),
      ).toBeVisible();

      // Search finds the newly created record through the real API.
      await page
        .getByPlaceholder("Search words, meanings, notes or tags...")
        .fill(word);
      await expect(page.getByText(word, { exact: true }).first()).toBeVisible({
        timeout: 12_000,
      });

      // The queue is shared with seeded due words, so assert the review flow
      // itself rather than assuming this new word is the first card.
      await page
        .getByRole("link", { name: "Revision", exact: true })
        .first()
        .click();
      await page.waitForURL("**/revision");
      await expect(page.getByText("Do you remember this word?")).toBeVisible();
      await page.getByRole("button", { name: /reveal meaning/i }).click();
      await expect(page.getByText("How well did you remember it?")).toBeVisible();
      await page.getByRole("button", { name: /^good/i }).click();
      await expect(page.getByText(/Last word scheduled again in/)).toBeVisible();
    } finally {
      // Clean up through the same authenticated session, even on failure.
      await deleteTestWords(page, word);
    }

    expect(pageErrors).toEqual([]);
  });

  test("explores the published library", async ({ page }) => {
    await signIn(page, learnerEmail, learnerPassword);
    await page
      .getByRole("link", { name: "Explore", exact: true })
      .first()
      .click();
    await page.waitForURL("**/explore");
    await expect(page.getByRole("heading", { name: "Explore" })).toBeVisible();
    await expect(page.getByText("Everyday English Essentials")).toBeVisible();
    await page.getByText("Everyday English Essentials").click();
    await expect(page.getByText("Save keeps the original. Copy makes it yours.")).toBeVisible();
    await expect(page.getByRole("button", { name: /copy words/i })).toBeVisible();
  });

  test("renders mobile navigation and hides the desktop sidebar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, learnerEmail, learnerPassword);
    await expect(
      page.getByRole("navigation", { name: "Mobile primary navigation" }),
    ).toBeVisible();
    await expect(page.getByText("Good morning").or(page.getByText("Good afternoon")).or(page.getByText("Good evening"))).toBeVisible();
  });
});

test.describe("admin console", () => {
  test("admin can open the console and taxonomy pages", async ({ page }) => {
    await signIn(page, adminEmail, adminPassword);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Admin overview" })).toBeVisible();
    await expect(page.getByText("Total users")).toBeVisible();

    await page
      .getByRole("link", { name: "Categories", exact: true })
      .first()
      .click();
    await page.waitForURL("**/admin/categories");
    await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
    await expect(page.getByText("Common Mistakes").first()).toBeVisible();

    await page.goto("/admin/vocabulary");
    await expect(
      page.getByRole("heading", { name: "Vocabulary Sets" }),
    ).toBeVisible();
    await page.getByRole("link", { name: /new vocabulary set/i }).click();
    await expect(page.getByText("Vocabulary items")).toBeVisible();
    await expect(page.getByText("Paste rows")).toBeVisible();
  });
});
