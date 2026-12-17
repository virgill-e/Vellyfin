// Captures des vues principales (revue visuelle), hors suite de tests :
// CAPTURES=<dossier> pnpm exec playwright test captures --project chromium
import { join } from "node:path";
import { test } from "./fixtures/app";
import { MOVIE, SERIES } from "./fixtures/data";

const OUT = process.env.CAPTURES;

test.describe("captures", () => {
  test.skip(!OUT, "Revue visuelle à la demande (variable CAPTURES)");
  test.use({ viewport: { width: 1440, height: 900 } });

  const views: [string, string][] = [
    ["accueil", "/"],
    ["serie", `/series/${SERIES.Id}`],
    ["film", `/item/${MOVIE.Id}`],
    ["episode", "/item/episode-2"],
    ["mediatheque", "/library/lib-movies"],
    ["recherche", "/search?q=test"],
    ["telechargements", "/downloads"],
  ];

  for (const [name, path] of views) {
    test(name, async ({ app, page }) => {
      await app.goto(path);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(600);
      await page.screenshot({ path: join(OUT!, `${name}.png`), fullPage: true });
    });
  }

  test("lecteur", async ({ app, page }) => {
    await app.goto("/play/episode-2");
    await page.waitForTimeout(2500);
    await page.mouse.move(700, 500);
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(OUT!, "lecteur.png") });
  });
});

test.describe("captures hors connexion", () => {
  test.skip(!OUT, "Revue visuelle à la demande (variable CAPTURES)");
  test.use({ viewport: { width: 1440, height: 900 }, appOptions: { signedIn: false } });

  test("connexion", async ({ app, page }) => {
    await app.goto("/connect");
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(OUT!, "connexion.png") });
  });
});
