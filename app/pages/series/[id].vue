<script setup lang="ts">
// Fiche série : bannière, choix de la saison, liste des épisodes (lecture / téléchargement).
import type { BaseItemDto, UserItemDataDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api/show-api";
import { backdropUrl, posterUrl } from "~/utils/images";
import { formatRuntime } from "~/utils/item-info";
import { formatClock, resumeSeconds } from "~/utils/progress";

const route = useRoute();
const session = useSessionStore();
const downloads = useDownloadsStore();

const seriesId = String(route.params.id);
const series = ref<BaseItemDto | null>(null);
const seasons = ref<BaseItemDto[]>([]);
const seasonId = ref<string | null>(null);
const episodes = ref<BaseItemDto[]>([]);
/** Épisode à lancer : en cours, sinon le suivant non vu (« À suivre »), sinon le premier. */
const next = ref<BaseItemDto | null>(null);
const loadingEpisodes = ref(false);
const error = ref("");

const base = computed(() => session.api?.basePath ?? "");
const banner = computed(() => (series.value && base.value ? backdropUrl(base.value, series.value) : undefined));
const meta = computed(() =>
  series.value
    ? [series.value.ProductionYear, series.value.OfficialRating, seasons.value.length && `${seasons.value.length} saison(s)`]
        .filter(Boolean)
        .join(" · ")
    : "",
);

onMounted(async () => {
  await downloads.init();
  const api = session.api;
  const userId = session.session?.userId;
  if (!api || !userId) return;
  try {
    const [item, seasonList, upNext] = await Promise.all([
      getLibraryApi(api).getItem({ itemId: seriesId, userId }),
      getShowApi(api).getSeasons({ seriesId, userId }),
      getShowApi(api)
        .getNextUp({ userId, seriesId, limit: 1, enableResumable: true, enableTotalRecordCount: false })
        .then((r) => r.data.Items?.[0] ?? null)
        .catch(() => null),
    ]);
    series.value = item.data;
    seasons.value = seasonList.data.Items ?? [];
    next.value = upNext;
    // Saison de l'épisode à suivre, sinon la première avec des épisodes non vus, sinon la première.
    const season =
      seasons.value.find((s) => upNext && s.Id === upNext.SeasonId) ??
      seasons.value.find((s) => (s.UserData?.UnplayedItemCount ?? 0) > 0) ??
      seasons.value[0];
    seasonId.value = season?.Id ?? null;
  } catch {
    error.value = "Impossible de charger la série.";
  }
});

watch(seasonId, async (id) => {
  const api = session.api;
  const userId = session.session?.userId;
  if (!api || !userId || !id) return;
  loadingEpisodes.value = true;
  try {
    const { data } = await getShowApi(api).getEpisodes({ seriesId, userId, seasonId: id, fields: ["Overview"] });
    episodes.value = data.Items ?? [];
    // Série jamais commencée : premier épisode de la première saison.
    if (!next.value && id === seasons.value[0]?.Id) next.value = episodes.value[0] ?? null;
  } catch {
    error.value = "Impossible de charger les épisodes.";
  } finally {
    loadingEpisodes.value = false;
  }
});

const nextLabel = computed(() => {
  const ep = next.value;
  if (!ep) return "";
  const at = resumeSeconds(ep.UserData?.PlaybackPositionTicks, ep.UserData?.Played);
  const code = `S${ep.ParentIndexNumber ?? "?"}É${ep.IndexNumber ?? "?"}`;
  return at > 0 ? `Reprendre ${code} · ${formatClock(at)}` : `Lecture ${code}`;
});

const batchMessage = ref("");

/** Ajoute des épisodes à la file (langue audio préférée, qualité choisie). */
function downloadEpisodes(list: BaseItemDto[], label: string) {
  error.value = "";
  const todo = list.filter((ep) => ep.Id && !downloads.statusOf(ep.Id));
  if (!todo.length) {
    batchMessage.value = `${label} : déjà téléchargé ou en file.`;
    return;
  }
  try {
    downloads.enqueue(todo.map((ep) => ({ itemId: ep.Id!, name: episodeName(ep), imageUrl: posterUrl(base.value, ep, 480) })));
    batchMessage.value = `${todo.length} épisode(s) ajouté(s) à la file de téléchargement.`;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
}

async function downloadNext(count = 5) {
  const api = session.api;
  const userId = session.session?.userId;
  const first = next.value;
  if (!api || !userId || !first?.Id) return;
  try {
    const { data } = await getShowApi(api).getEpisodes({ seriesId, userId, startItemId: first.Id, limit: count });
    downloadEpisodes(data.Items ?? [], `Les ${count} prochains épisodes`);
  } catch {
    error.value = "Impossible de lister les prochains épisodes.";
  }
}

const seasonName = computed(() => seasons.value.find((s) => s.Id === seasonId.value)?.Name ?? "Saison");

/** Nouvel état « vu » d'un épisode : la liste et l'épisode à suivre restent cohérents. */
function setPlayed(ep: BaseItemDto, data: UserItemDataDto) {
  ep.UserData = data;
  if (next.value?.Id === ep.Id) next.value = { ...next.value, UserData: data };
}

const watchedCount = computed(() => episodes.value.filter((ep) => ep.UserData?.Played).length);

function episodeName(ep: BaseItemDto) {
  return `${series.value?.Name ?? ""} · S${ep.ParentIndexNumber ?? "?"}É${ep.IndexNumber ?? "?"} · ${ep.Name ?? ""}`;
}
</script>

<template>
  <div class="min-h-screen pb-16">
    <AppHeader />

    <section class="relative h-[60vh] min-h-[380px] w-full overflow-hidden">
      <img v-if="banner" :src="banner" alt="" class="absolute inset-0 h-full w-full object-cover" />
      <div class="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
      <div class="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-surface to-transparent" />
      <div v-if="series" class="relative z-10 flex h-full max-w-4xl flex-col justify-end gap-3 px-6 pb-12 sm:px-12">
        <h1 class="text-5xl font-black leading-none drop-shadow-lg">{{ series.Name }}</h1>
        <p v-if="meta" class="text-sm font-medium text-zinc-300">{{ meta }}</p>
        <p v-if="series.Overview" class="line-clamp-3 max-w-2xl text-zinc-100 drop-shadow">{{ series.Overview }}</p>
        <div v-if="next" class="mt-2 flex flex-wrap gap-3">
          <NuxtLink :to="`/play/${next.Id}`" class="btn-play">
            <svg viewBox="0 0 24 24" class="size-6 fill-current" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
            {{ nextLabel }}
          </NuxtLink>
          <NuxtLink :to="`/item/${next.Id}`" class="btn-secondary" :title="next.Name ?? undefined">
            <svg viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" stroke-linecap="round" />
            </svg>
            Plus d'infos
          </NuxtLink>
          <button class="btn-secondary" title="Télécharger cet épisode et les 4 suivants" @click="downloadNext()">
            <DownloadIcon :status="null" />
            5 prochains épisodes
          </button>
        </div>
      </div>
    </section>

    <p v-if="error" role="alert" class="mx-6 mb-6 rounded bg-zinc-800 px-4 py-3 text-sm sm:mx-12">{{ error }}</p>

    <section class="px-6 sm:px-12">
      <div class="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold">Épisodes</h2>
          <p v-if="episodes.length" class="mt-1 text-sm tabular-nums text-zinc-400">
            {{ watchedCount }} / {{ episodes.length }} vu{{ watchedCount > 1 ? "s" : "" }}
          </p>
        </div>
        <div class="flex items-center gap-3">
          <button
            v-if="episodes.length"
            class="btn-ghost"
            :title="`Télécharger tous les épisodes de ${seasonName}`"
            @click="downloadEpisodes(episodes, seasonName)"
          >
            <DownloadIcon :status="null" />
            Télécharger la saison
          </button>
          <select v-if="seasons.length" v-model="seasonId" class="field min-h-10 bg-surface-raised py-2 text-base" aria-label="Saison">
            <option v-for="s in seasons" :key="s.Id" :value="s.Id">{{ s.Name }}</option>
          </select>
        </div>
      </div>
      <p v-if="batchMessage" role="status" class="mb-4 text-sm text-zinc-400">
        {{ batchMessage }} <NuxtLink to="/downloads" class="underline">Voir les téléchargements</NuxtLink>
      </p>

      <p v-if="loadingEpisodes" class="text-zinc-500">Chargement…</p>
      <ol v-else class="-mx-4 flex flex-col gap-1" data-episodes>
        <li
          v-for="ep in episodes"
          :key="ep.Id"
          class="group flex items-center gap-5 rounded-lg px-4 py-4 transition-colors duration-150"
          :class="ep.Id === next?.Id ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'"
          :data-played="ep.UserData?.Played ? '' : undefined"
        >
          <span
            class="w-8 shrink-0 text-center text-2xl tabular-nums"
            :class="ep.UserData?.Played ? 'text-zinc-600' : 'text-zinc-400'"
          >
            {{ ep.IndexNumber }}
          </span>

          <NuxtLink
            :to="`/play/${ep.Id}`"
            class="relative aspect-video w-44 shrink-0 overflow-hidden rounded-md bg-surface-raised md:w-56"
            :aria-label="`Lire ${ep.Name}`"
          >
            <img
              v-if="posterUrl(base, ep, 480)"
              :src="posterUrl(base, ep, 480)"
              alt=""
              loading="lazy"
              class="img-edge h-full w-full rounded-md object-cover transition-opacity duration-200"
              :class="ep.UserData?.Played && 'opacity-50 group-hover:opacity-100'"
            />
            <span class="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
              <span class="grid size-11 place-items-center rounded-full border-2 border-white bg-black/50">
                <svg viewBox="0 0 24 24" class="size-5 fill-white" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
              </span>
            </span>
            <span
              v-if="ep.UserData?.Played"
              class="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/75 py-0.5 pl-1.5 pr-2 text-xs font-semibold backdrop-blur-sm"
            >
              <svg viewBox="0 0 24 24" class="size-3.5 fill-none stroke-white stroke-[3.5]" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Vu
            </span>
            <div v-else-if="(ep.UserData?.PlayedPercentage ?? 0) > 0" class="absolute inset-x-0 bottom-0 h-1 bg-zinc-600/80">
              <div class="h-full bg-accent" :style="{ width: `${ep.UserData?.PlayedPercentage}%` }" />
            </div>
          </NuxtLink>

          <div class="min-w-0 flex-1">
            <p v-if="ep.Id === next?.Id" class="mb-1 text-xs font-semibold uppercase tracking-wider text-accent">À suivre</p>
            <div class="mb-1 flex items-baseline justify-between gap-4">
              <NuxtLink
                :to="`/item/${ep.Id}`"
                class="truncate font-semibold hover:underline"
                :class="ep.UserData?.Played && 'text-zinc-300'"
              >
                {{ ep.Name }}
              </NuxtLink>
              <span class="shrink-0 text-sm tabular-nums text-zinc-400">{{ formatRuntime(ep.RunTimeTicks) }}</span>
            </div>
            <p v-if="ep.Overview" class="line-clamp-2 text-sm text-zinc-400">{{ ep.Overview }}</p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <PlayedToggle
              :item-id="ep.Id!"
              :played="ep.UserData?.Played === true"
              :name="ep.Name ?? undefined"
              :class="!ep.UserData?.Played && 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100'"
              @update="setPlayed(ep, $event)"
              @error="error = $event"
            />
            <DownloadButton
              :item-id="ep.Id!"
              :name="episodeName(ep)"
              :image-url="posterUrl(base, ep, 480)"
              @error="error = $event"
            />
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>
