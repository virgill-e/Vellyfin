<script setup lang="ts">
// Bouton rond « Vu » : marque un film ou un épisode comme vu / non vu sur le serveur
// et renvoie les nouvelles données utilisateur au parent.
import type { UserItemDataDto } from "@jellyfin/sdk/lib/generated-client/models";
import { getUserDataApi } from "@jellyfin/sdk/lib/utils/api/user-data-api";

const props = defineProps<{ itemId: string; played: boolean; name?: string }>();
const emit = defineEmits<{ update: [data: UserItemDataDto]; error: [message: string] }>();

const session = useSessionStore();
const busy = ref(false);

const label = computed(() => {
  const what = props.name ? ` « ${props.name} »` : "";
  return props.played ? `Marquer${what} comme non vu` : `Marquer${what} comme vu`;
});

async function toggle() {
  const api = session.api;
  const userId = session.session?.userId;
  if (!api || !userId || busy.value) return;
  busy.value = true;
  try {
    const userData = getUserDataApi(api);
    const { data } = props.played
      ? await userData.markUnplayedItem({ itemId: props.itemId, userId })
      : await userData.markPlayedItem({ itemId: props.itemId, userId });
    emit("update", data);
  } catch {
    emit("error", "Impossible de modifier l'état « vu ».");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <button
    type="button"
    class="icon-button"
    :class="played ? 'border-white bg-white text-black hover:bg-white/85' : 'border-white/60 bg-black/40 text-white hover:border-white'"
    :aria-pressed="played"
    :aria-label="label"
    :title="played ? 'Vu · marquer comme non vu' : 'Marquer comme vu'"
    :disabled="busy"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-[3]" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </button>
</template>
