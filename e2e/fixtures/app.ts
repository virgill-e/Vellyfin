// Ouvre l'app comme dans Tauri : le cœur Rust et le serveur Jellyfin sont simulés,
// l'interface est le vrai build de production.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test as base, expect, type Page, type Route } from "@playwright/test";
import type { DownloadMeta } from "../../app/utils/native";
import { EPISODES, ITEMS, LATEST, MOVIE, SEASON, SERVER, SERVER_URL, USER, VIEWS } from "./data";

export interface AppOptions {
  /** Session déjà ouverte (sinon : écran de connexion). */
  signedIn?: boolean;
  /** Serveur injoignable. */
  offline?: boolean;
  /** Téléchargements présents sur le disque. */
  downloads?: DownloadMeta[];
  /** Date affichée par l'app (thème de Noël du 1er décembre au 6 janvier). */
  date?: Date;
}

const MEDIA = join(import.meta.dirname, "..", "media");
/** Images de remplacement (dégradés) : affiche, fond, vignette d'épisode. */
function image(type: string | undefined | null, kind: string): Response {
  const file = kind === "Backdrop" ? "backdrop.jpg" : type === "Episode" ? "thumb.jpg" : "poster.jpg";
  return new Response(readFileSync(join(MEDIA, "images", file)), { headers: { "Content-Type": "image/jpeg" } });
}


export class App {
  /** Requêtes que le serveur simulé ne sait pas traiter (à ajouter dans `answer`). */
  readonly unknownRequests: string[] = [];
  /** Erreurs JavaScript non rattrapées dans la page. */
  readonly pageErrors: string[] = [];
  offline: boolean;

  constructor(
    readonly page: Page,
    private readonly options: AppOptions,
  ) {
    this.offline = options.offline ?? false;
  }

  async setup() {
    const { page, options } = this;
    page.on("pageerror", (error) => this.pageErrors.push(error.message));
    await page.clock.setFixedTime(options.date ?? new Date(2026, 6, 14, 20, 0));
    await page.addInitScript(mockTauri, {
      downloads: options.downloads ?? [],
      session: options.signedIn
        ? {
            server: { url: SERVER_URL, id: SERVER.Id, name: SERVER.ServerName, version: SERVER.Version },
            session: {
              serverUrl: SERVER_URL,
              serverId: SERVER.Id,
              serverName: SERVER.ServerName,
              userId: USER.Id,
              userName: USER.Name,
            },
          }
        : null,
    });
    await page.route(`${SERVER_URL}/**`, (route) => this.serve(route));
  }

  async goto(path: string) {
    await this.page.goto(path);
  }

  private async serve(route: Route) {
    if (this.offline) return route.abort("internetdisconnected");
    const request = route.request();
    const url = new URL(request.url());
    const answer = this.answer(request.method(), url);
    if (answer === undefined) {
      this.unknownRequests.push(`${request.method()} ${url.pathname}`);
      return route.fulfill({ status: 404, body: "" });
    }
    if (answer instanceof Response) {
      return route.fulfill({
        status: answer.status,
        headers: Object.fromEntries(answer.headers),
        body: Buffer.from(await answer.arrayBuffer()),
      });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) });
  }

  /** Réponse du serveur simulé ; `undefined` = requête inconnue. */
  private answer(method: string, url: URL): unknown {
    const path = url.pathname;
    const query = url.searchParams;
    const item = (id: string) => ITEMS.find((i) => i.Id === id);
    const list = (items: unknown[]) => ({ Items: items, TotalRecordCount: items.length, StartIndex: 0 });
    let m: RegExpMatchArray | null;

    if ((m = path.match(/^\/Items\/([^/]+)\/Images\/(\w+)/))) return image(item(m[1]!)?.Type, m[2]!);
    if (/\/Images\/|^\/Branding\/Splashscreen$/.test(path)) return image(undefined, "Backdrop");
    if ((m = path.match(/^\/videos\/[^/]+\/([\w.]+)$/))) {
      const file = m[1]!;
      const type = file.endsWith(".m3u8") ? "application/vnd.apple.mpegurl" : "video/mp4";
      return new Response(readFileSync(join(MEDIA, file)), { headers: { "Content-Type": type } });
    }

    if (method === "GET") {
      if (path === "/System/Info/Public" || path === "/System/Info") return SERVER;
      if (path === "/System/Ping") return "Jellyfin Server";
      if (path === "/Users/Public") return [];
      if (path === "/QuickConnect/Enabled") return false;
      if (path === "/Users/Me") return USER;
      if (path === "/UserViews") return list(VIEWS);
      if (path === "/Items/Latest") return LATEST;
      if (path === "/Shows/NextUp") return list([EPISODES[1]]);
      if (path === "/Sessions") return [];
      if (/^\/Shows\/[^/]+\/Seasons$/.test(path)) return list([SEASON]);
      if (/^\/Shows\/[^/]+\/Episodes$/.test(path)) return list(EPISODES);
      if (/^\/MediaSegments\//.test(path)) return list([]);
      if (/^\/Items\/[^/]+\/Similar$/.test(path)) return list([]);
      if (path === "/Persons") return list([]);
      if ((m = path.match(/^\/UserItems\/([^/]+)\/UserData$/))) return item(m[1]!)?.UserData ?? {};
      if ((m = path.match(/^\/Items\/([^/]+)$/))) {
        return item(m[1]!) ?? new Response("", { status: 404 });
      }
      if (path === "/Items") {
        if (query.get("filters")?.includes("IsResumable")) return list([]);
        const types = query.getAll("includeItemTypes").flatMap((t) => t.split(","));
        const parent = query.get("parentId");
        const search = query.get("searchTerm")?.toLowerCase();
        return list(
          ITEMS.filter(
            (i) =>
              (!types.length || types.includes(i.Type!)) &&
              (!parent || i.ParentId === parent) &&
              (!search || i.Name!.toLowerCase().includes(search)),
          ),
        );
      }
    }

    if (method === "POST") {
      if (path === "/Users/AuthenticateByName") {
        return { AccessToken: "e2e-token", ServerId: SERVER.Id, User: USER };
      }
      if ((m = path.match(/^\/Items\/([^/]+)\/PlaybackInfo$/))) {
        const id = m[1]!;
        return {
          PlaySessionId: "play-session",
          MediaSources: [
            {
              Id: id,
              RunTimeTicks: MOVIE.RunTimeTicks,
              DefaultAudioStreamIndex: 1,
              TranscodingUrl: `/videos/${id}/main.m3u8?MediaSourceId=${id}&AudioStreamIndex=1&TranscodeReasons=DirectPlayError`,
              MediaStreams: [
                { Type: "Video", Index: 0, Codec: "vp9" },
                { Type: "Audio", Index: 1, Codec: "opus", Language: "fre", DisplayTitle: "Français" },
              ],
            },
          ],
        };
      }
      if (/^\/Sessions\/(Playing|Logout)/.test(path)) return new Response(null, { status: 204 });
      if (/^\/UserItems\/[^/]+\/UserData$/.test(path)) return {};
      if (/^\/UserPlayedItems\//.test(path)) return { Played: true, PlayCount: 1, PlaybackPositionTicks: 0 };
    }

    if (method === "DELETE") {
      if (path === "/Videos/ActiveEncodings") return new Response(null, { status: 204 });
      if (/^\/UserPlayedItems\//.test(path)) return { Played: false, PlayCount: 0, PlaybackPositionTicks: 0 };
    }

    return undefined;
  }
}

/** Remplace le pont Tauri (exécuté dans la page, avant le code de l'app). */
function mockTauri({ downloads, session }: { downloads: unknown[]; session: { server: unknown; session: unknown } | null }) {
  const callbacks = new Map<number, (payload: unknown) => void>();
  let nextId = 1;
  const w = window as unknown as Record<string, unknown>;
  w.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} };
  w.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: "main" }, currentWebview: { windowLabel: "main", label: "main" } },
    transformCallback(callback: (payload: unknown) => void, once: boolean) {
      const id = nextId++;
      callbacks.set(id, (payload) => {
        if (once) callbacks.delete(id);
        callback?.(payload);
      });
      return id;
    },
    unregisterCallback(id: number) {
      callbacks.delete(id);
    },
    convertFileSrc(path: string) {
      return `http://asset.localhost/${encodeURIComponent(path)}`;
    },
    async invoke(cmd: string) {
      switch (cmd) {
        case "plugin:app|version":
          return "0.0.0-e2e";
        case "plugin:updater|check":
          return null;
        case "plugin:event|listen":
          return nextId++;
        case "device_id":
          return "e2e-device";
        case "token_load":
          return "e2e-token";
        case "downloads_list":
          return downloads;
        case "downloads_usage":
          return { used: 0, free: 50_000_000_000 };
        case "plugin:window|is_fullscreen":
          return false;
        default:
          return null;
      }
    },
  };
  if (session && !localStorage.getItem("vellyfin.session")) {
    localStorage.setItem("vellyfin.server", JSON.stringify(session.server));
    localStorage.setItem("vellyfin.session", JSON.stringify(session.session));
  }
}

export const test = base.extend<{ appOptions: AppOptions; app: App }>({
  appOptions: [{ signedIn: true }, { option: true }],
  app: async ({ page, appOptions }, use) => {
    const app = new App(page, appOptions);
    await app.setup();
    await use(app);
    // Toute erreur JavaScript non rattrapée fait échouer le test.
    expect(app.pageErrors, "erreurs JavaScript dans la page").toEqual([]);
  },
});

export { expect };

/** L'écran de mise à jour ne doit jamais couvrir l'app une fois démarrée. */
export async function expectNoUpdateScreen(page: Page) {
  await expect(page.locator("[data-update-gate]")).toHaveCount(0);
}
