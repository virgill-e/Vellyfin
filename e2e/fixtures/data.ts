// Contenu du serveur Jellyfin simulé : une médiathèque films, une médiathèque séries.
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";

export const SERVER_URL = "https://jellyfin.test";
export const SERVER = { Id: "srv-test", ServerName: "Serveur de test", Version: "12.4.0", ProductName: "Jellyfin Server" };
export const USER = { Id: "user-1", Name: "Alex" };

const TICKS = 10_000_000;
const userData = { PlaybackPositionTicks: 0, PlayCount: 0, Played: false, IsFavorite: false };

export const VIEWS: BaseItemDto[] = [
  { Id: "lib-movies", Name: "Films", Type: "CollectionFolder", CollectionType: "movies" },
  { Id: "lib-shows", Name: "Séries", Type: "CollectionFolder", CollectionType: "tvshows" },
];

export const MOVIE: BaseItemDto = {
  Id: "movie-1",
  Name: "Film de test",
  Type: "Movie",
  ParentId: "lib-movies",
  ProductionYear: 2024,
  OfficialRating: "Tous publics",
  RunTimeTicks: 6 * TICKS,
  Overview: "Un film de six secondes pour vérifier la lecture.",
  ImageTags: { Primary: "p" },
  BackdropImageTags: ["b"],
  Genres: ["Test"],
  People: [],
  UserData: { ...userData },
};

export const SERIES: BaseItemDto = {
  Id: "series-1",
  Name: "Série de test",
  Type: "Series",
  ParentId: "lib-shows",
  ProductionYear: 2023,
  Overview: "Une série pour vérifier les fiches et les épisodes.",
  ImageTags: { Primary: "p" },
  BackdropImageTags: ["b"],
  UserData: { ...userData, UnplayedItemCount: 2 },
};

export const SEASON: BaseItemDto = {
  Id: "season-1",
  Name: "Saison 1",
  Type: "Season",
  SeriesId: SERIES.Id,
  SeriesName: SERIES.Name,
  IndexNumber: 1,
  ImageTags: { Primary: "p" },
  UserData: { ...userData },
};

/** Épisode 1 vu, épisode 2 entamé (40 %), épisode 3 jamais lu. */
function episode(index: number, state: Partial<typeof userData> & { PlayedPercentage?: number } = {}): BaseItemDto {
  return {
    Id: `episode-${index}`,
    Name: `Épisode ${index}`,
    Type: "Episode",
    SeriesId: SERIES.Id,
    SeriesName: SERIES.Name,
    SeasonId: SEASON.Id,
    SeasonName: SEASON.Name,
    ParentIndexNumber: 1,
    IndexNumber: index,
    RunTimeTicks: 6 * TICKS,
    Overview: `Résumé de l'épisode ${index}.`,
    ImageTags: { Primary: "p" },
    SeriesPrimaryImageTag: "p",
    ParentBackdropItemId: SERIES.Id,
    ParentBackdropImageTags: ["b"],
    UserData: { ...userData, ...state },
  };
}

export const EPISODES = [
  episode(1, { Played: true, PlayCount: 1 }),
  episode(2, { PlaybackPositionTicks: 2.4 * TICKS, PlayedPercentage: 40 }),
  episode(3),
];

export const ITEMS: BaseItemDto[] = [MOVIE, SERIES, SEASON, ...EPISODES];

/**
 * Derniers ajouts tels que Jellyfin les renvoie : la même série apparaît deux fois
 * (une entrée par saison, identifiants différents). L'app ne doit en afficher qu'une.
 */
export const LATEST: BaseItemDto[] = [
  SERIES,
  { ...SERIES, Id: "series-1-saison-2" },
  MOVIE,
];
