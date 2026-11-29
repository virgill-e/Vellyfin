import { describe, expect, it } from "vitest";
import { portraitUrl } from "../../app/utils/images";

const BASE = "https://jellyfin.example.com";

describe("portraitUrl", () => {
  it("utilise l'affiche de la série pour un épisode", () => {
    const url = portraitUrl(BASE, {
      Id: "ep",
      Type: "Episode",
      SeriesId: "serie",
      SeriesPrimaryImageTag: "t1",
      ImageTags: { Primary: "t2" },
    });
    expect(url).toBe(`${BASE}/Items/serie/Images/Primary?maxWidth=300&tag=t1`);
  });

  it("garde l'image de l'épisode si la série n'a pas d'affiche", () => {
    const url = portraitUrl(BASE, { Id: "ep", Type: "Episode", SeriesId: "serie", ImageTags: { Primary: "t2" } });
    expect(url).toBe(`${BASE}/Items/ep/Images/Primary?maxWidth=300&tag=t2`);
  });

  it("utilise l'affiche du film", () => {
    expect(portraitUrl(BASE, { Id: "film", Type: "Movie", ImageTags: { Primary: "t3" } })).toBe(
      `${BASE}/Items/film/Images/Primary?maxWidth=300&tag=t3`,
    );
  });
});
