// Parcours essentiels, vérifiés avant chaque publication (CI et workflow de release).
import type { DownloadMeta } from "../app/utils/native";
import { expect, expectNoUpdateScreen, test } from "./fixtures/app";
import { MOVIE, SERVER, USER } from "./fixtures/data";

test.describe("connexion", () => {
  test.use({ appOptions: { signedIn: false } });

  test("adresse du serveur, identifiants, puis accueil", async ({ app, page }) => {
    await app.goto("/");
    await expect(page).toHaveURL(/\/connect$/);
    await page.getByLabel("Adresse du serveur").fill("jellyfin.test");
    await page.getByRole("button", { name: "Continuer" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Nom d'utilisateur").fill(USER.Name);
    await page.getByLabel("Mot de passe").fill("mot-de-passe-de-test");
    await page.getByLabel("Mot de passe").press("Enter");

    await expect(page.getByRole("heading", { name: "Ajoutés récemment" })).toBeVisible();
    await expectNoUpdateScreen(page);
    expect(app.unknownRequests).toEqual([]);
  });
});

test.describe("accueil", () => {
  test("bannière, rangées et une seule carte par série", async ({ app, page }) => {
    await app.goto("/");
    await expect(page.getByRole("heading", { name: MOVIE.Name! })).toBeVisible();
    const latest = page.locator("section", { has: page.getByRole("heading", { name: "Ajoutés récemment" }) });
    await expect(latest.getByText("Série de test", { exact: true })).toHaveCount(1);
    await expect(latest.getByText(MOVIE.Name!, { exact: true })).toHaveCount(1);
    await expectNoUpdateScreen(page);
    expect(app.unknownRequests).toEqual([]);
  });

  test("thème de Noël pendant les fêtes", async ({ app, page }) => {
    await app.page.clock.setFixedTime(new Date(2026, 11, 15, 20, 0));
    await app.goto("/");
    await expect(page.getByText("Joyeuses fêtes").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ajoutés récemment" })).toBeVisible();
    await expectNoUpdateScreen(page);
  });
});

test.describe("fiches", () => {
  test("fiche d'un film", async ({ app, page }) => {
    await app.goto(`/item/${MOVIE.Id}`);
    await expect(page.getByRole("heading", { name: MOVIE.Name!, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lecture" }).or(page.getByRole("button", { name: "Lecture" }))).toBeVisible();
    expect(app.unknownRequests).toEqual([]);
  });

  test("fiche d'une série avec ses épisodes", async ({ app, page }) => {
    await app.goto("/series/series-1");
    await expect(page.getByRole("heading", { name: "Série de test", level: 1 })).toBeVisible();
    await expect(page.getByText("Épisode 1", { exact: false }).first()).toBeVisible();
    expect(app.unknownRequests).toEqual([]);
  });

  test("les épisodes vus sont signalés et se marquent d'un clic", async ({ page, app }) => {
    await app.goto("/series/series-1");
    const rows = page.locator("[data-episodes] > li");
    await expect(rows).toHaveCount(3);
    await expect(page.getByText("1 / 3 vu")).toBeVisible();

    // Épisode 1 vu : badge et bouton enfoncé ; épisode 2 entamé : « À suivre ».
    await expect(rows.nth(0)).toHaveAttribute("data-played", "");
    await expect(rows.nth(0).getByText("Vu", { exact: true })).toBeVisible();
    await expect(rows.nth(0).getByRole("button", { name: /comme non vu/ })).toHaveAttribute("aria-pressed", "true");
    await expect(rows.nth(1).getByText("À suivre")).toBeVisible();
    await expect(rows.nth(1)).not.toHaveAttribute("data-played");

    // Marquer l'épisode 3 comme vu met la liste et le compteur à jour.
    await rows.nth(2).hover();
    await rows.nth(2).getByRole("button", { name: /comme vu/ }).click();
    await expect(rows.nth(2)).toHaveAttribute("data-played", "");
    await expect(page.getByText("2 / 3 vus")).toBeVisible();
    expect(app.unknownRequests).toEqual([]);
  });
});

test.describe("lecture", () => {
  for (const [label, date] of [
    ["hors période des fêtes", new Date(2026, 6, 14, 20, 0)],
    // Régression 0.6.6 : l'écran de mise à jour couvrait le lecteur pendant les fêtes.
    ["pendant les fêtes", new Date(2026, 11, 15, 20, 0)],
  ] as const) {
    test(`un épisode se lit, sans rien par-dessus la vidéo (${label})`, async ({ app, page }) => {
      await app.page.clock.setFixedTime(date);
      await app.goto("/play/episode-1");

      const video = page.locator("video");
      await expect(video).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
      await expectNoUpdateScreen(page);
      await expect(page.locator(".snowfall")).toHaveCount(0);

      // La vidéo est au premier plan : rien ne la recouvre en son centre.
      const box = (await video.boundingBox())!;
      const covered = await page.evaluate(
        ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest("[data-update-gate]"),
        [box.x + box.width / 2, box.y + box.height / 2],
      );
      expect(covered).toBe(false);

      // Le flux HLS du serveur simulé est chargé ; sous Chromium, la lecture avance.
      // (WebKit sans affichage ne fait pas avancer la vidéo de façon fiable.)
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
      if (test.info().project.name === "chromium") {
        await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
      }
      expect(app.unknownRequests).toEqual([]);
    });
  }

  test("depuis la fiche d'un film, le bouton Lecture ouvre le lecteur", async ({ app, page }) => {
    await app.goto(`/item/${MOVIE.Id}`);
    await page.getByRole("link", { name: "Lecture" }).or(page.getByRole("button", { name: "Lecture" })).first().click();
    await expect(page).toHaveURL(new RegExp(`/play/${MOVIE.Id}`));
    await expect(page.locator("video")).toBeVisible();
    await expectNoUpdateScreen(page);
  });
});

test.describe("hors ligne", () => {
  const download: DownloadMeta = {
    serverId: SERVER.Id,
    userId: USER.Id,
    itemId: MOVIE.Id!,
    name: MOVIE.Name!,
    state: "completed",
    segments: 3,
    variant: "bitrate=original;audio=1;source=movie-1",
    file: "/tmp/vellyfin-e2e/movie-1/video.mp4",
    image: null,
    subtitles: [],
    info: { kind: "Movie", runtimeTicks: MOVIE.RunTimeTicks },
    size: 170_000,
  };
  test.use({ appOptions: { signedIn: true, offline: true, downloads: [download] } });

  test("serveur injoignable : les téléchargements restent accessibles", async ({ app, page }) => {
    await app.goto("/");
    await expect(page).toHaveURL(/\/downloads/);
    await expect(page.getByRole("status").filter({ hasText: "Hors ligne" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Disponibles hors ligne" })).toBeVisible();
    await expect(page.getByText(MOVIE.Name!).first()).toBeVisible();
    await expectNoUpdateScreen(page);
  });
});
