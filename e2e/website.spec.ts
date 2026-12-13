import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // The 26 MB autoplay video is checked separately with HEAD requests below.
  // Do not download or decode it for every DOM interaction test.
  await page.route("**/assets/video/TheSkyviewRooftop.mp4", (route) =>
    route.abort(),
  );
});

test("homepage renders the real SkyView story and required sections", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  const response = await page.goto("/", { waitUntil: "load" });
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: /dining above\s+the\s+ordinary/i }),
  ).toBeVisible();

  await expect(page.locator("#about-us")).toHaveCount(1);
  await expect(page.locator("#menu")).toHaveCount(1);
  await expect(page.locator("#why-us")).toHaveCount(1);
  await expect(page.locator("#banquet")).toHaveCount(1);
  await expect(page.locator("#events")).toHaveCount(1);
  await expect(page.locator("#gallery")).toHaveCount(1);
  await expect(page.locator("#book")).toHaveCount(1);
  await expect(page.locator("#contact-us")).toHaveCount(1);

  await expect(
    page.locator('video[src="/assets/video/TheSkyviewRooftop.mp4"]'),
  ).toHaveCount(1);

  expect(pageErrors).toEqual([]);
});

test("reservation form prepares a complete WhatsApp enquiry without claiming confirmation", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = ((url?: string | URL) => {
      (window as Window & { __skyviewWhatsAppUrl?: string }).__skyviewWhatsAppUrl =
        String(url ?? "");
      return null;
    }) as typeof window.open;
  });
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#book").evaluate((element) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await expect(page.locator('#book input[name="name"]')).toBeVisible();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateValue = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    String(tomorrow.getDate()).padStart(2, "0"),
  ].join("-");

  await page.locator('#book input[name="name"]').fill("SkyView Browser Test");
  await page.locator('#book input[name="phone"]').fill("+91 90000 12345");
  await page.locator('#book input[name="date"]').fill(dateValue);
  await page.locator('#book input[name="time"]').fill("19:30");
  await page.locator('#book input[name="guests"]').fill("4");
  await page.locator('#book input[name="occasion"]').fill("Birthday dinner");
  await page.locator('#book textarea[name="message"]').fill("Window-side table enquiry");

  await page.getByRole("button", { name: /prepare whatsapp enquiry/i }).click();
  const whatsappUrl = await page.evaluate(
    () =>
      (window as Window & { __skyviewWhatsAppUrl?: string })
        .__skyviewWhatsAppUrl ?? "",
  );
  expect(whatsappUrl).toContain("wa.me");
  const message = new URL(whatsappUrl).searchParams.get("text") ?? "";
  expect(message).toContain("SkyView Browser Test");
  expect(message).toContain("+91 90000 12345");
  expect(message).toContain("Birthday dinner");
  expect(message).toContain("Window-side table enquiry");

  await expect(page.locator('#book [aria-live="polite"]')).toContainText(
    "does not confirm a reservation",
  );
});

test("celebration links carry the selected occasion into the enquiry form", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#events").scrollIntoViewIfNeeded();
  const occasionRail = page.getByRole("region", { name: /occasions carousel/i });
  await occasionRail.evaluate((element) => {
    element.scrollTo({ left: 0, behavior: "instant" });
  });
  const birthdayCard = page.getByRole("link", { name: /plan a birthday celebration/i });
  await birthdayCard.scrollIntoViewIfNeeded();
  await expect(birthdayCard).toBeVisible();
  await birthdayCard.click();
  await expect(page.locator('#book input[name="occasion"]')).toHaveValue("Birthdays");
  await expect(page.locator('#book textarea[name="message"]')).toHaveValue(
    "I'd like to plan a birthday celebrations.",
  );
});

test("responsive layouts do not create horizontal page overflow", async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(
      dimensions.document,
      "horizontal overflow at viewport width " + width,
    ).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});


test("actual venue hero video and poster assets are served", async ({ request }) => {
  const [video, poster] = await Promise.all([
    request.fetch("/assets/video/TheSkyviewRooftop.mp4", { method: "HEAD" }),
    request.fetch("/assets/restuarant-img/night_view.jpg", { method: "HEAD" }),
  ]);

  expect(video.status()).toBe(200);
  expect(video.headers()["content-type"]).toContain("video/mp4");
  expect(poster.status()).toBe(200);
  expect(poster.headers()["content-type"]).toMatch(/image\/(jpeg|webp|png)/);
});

test("hero video respects reduced-motion preferences", async ({ page }) => {
  await page.unroute("**/assets/video/TheSkyviewRooftop.mp4");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "load" });
  const heroVideo = page.locator("#home video");
  await expect(heroVideo).toHaveCount(1);
  await expect
    .poll(() =>
      heroVideo.evaluate((element) => (element as HTMLVideoElement).paused),
    )
    .toBe(true);
});
