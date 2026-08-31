<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import Select from 'primevue/select';
import DatePicker from 'primevue/datepicker';
import InputText from 'primevue/inputtext';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Message from 'primevue/message';
import Card from 'primevue/card';
import { usePostsStore } from '@/stores/posts';
import { postsApi } from '@/services/api';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import { POST_TYPE_LABELS, POST_STATUS_LABELS } from '@/types';
import type { ScheduledPost, Platform } from '@/types';

const postsStore = usePostsStore();
const scheduled = ref<ScheduledPost[]>([]);
const selectedPostId = ref('');
const publishPostId = ref('');
const publishPlatform = ref<Platform>('facebook');
const scheduleDate = ref<Date | null>(null);
const scheduleTime = ref('09:00');
const platform = ref('both');
const message = ref('');
const publishMessage = ref('');
const publishSuccess = ref(false);

const platformOptions = [
  { label: 'Solo Facebook', value: 'facebook' },
  { label: 'Solo Instagram', value: 'instagram' },
  { label: 'Facebook + Instagram', value: 'both' },
];

const scheduledPosts = computed(() =>
  postsStore.posts.filter((p) => p.status === 'scheduled' || p.status === 'draft'),
);

const publishablePosts = computed(() =>
  postsStore.posts.filter((p) => ['draft', 'scheduled', 'failed'].includes(p.status)),
);

const postSelectOptions = computed(() =>
  publishablePosts.value.map((post) => ({
    label: `${POST_TYPE_LABELS[post.type]} — ${post.content.substring(0, 40)}...`,
    value: post.id,
  })),
);

const scheduleSelectOptions = computed(() =>
  scheduledPosts.value.map((post) => ({
    label: `${POST_TYPE_LABELS[post.type]} — ${post.content.substring(0, 40)}...`,
    value: post.id,
  })),
);

onMounted(async () => {
  await postsStore.fetchPosts();
  scheduled.value = await postsApi.getScheduled();
});

async function handleSchedule() {
  if (!selectedPostId.value || !scheduleDate.value) return;

  const dateStr = scheduleDate.value.toISOString().substring(0, 10);
  const scheduledAt = `${dateStr}T${scheduleTime.value}:00-06:00`;
  await postsStore.schedulePost(selectedPostId.value, scheduledAt, platform.value);
  scheduled.value = await postsApi.getScheduled();
  message.value = '¡Publicación programada exitosamente!';
  setTimeout(() => { message.value = ''; }, 3000);
}

async function handlePublishNow() {
  if (!publishPostId.value) return;

  publishMessage.value = '';
  try {
    await postsStore.publishPost(publishPostId.value, publishPlatform.value);
    scheduled.value = await postsApi.getScheduled();
    publishSuccess.value = true;
    publishMessage.value = '¡Publicado exitosamente en Meta!';
  } catch {
    publishSuccess.value = false;
    publishMessage.value = postsStore.publishError ?? 'Error al publicar';
  }
  setTimeout(() => { publishMessage.value = ''; }, 4000);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString('es-HN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const calendarDays = computed(() => {
  const days: Record<string, typeof postsStore.posts> = {};
  postsStore.posts
    .filter((p) => p.scheduledAt)
    .forEach((p) => {
      const day = p.scheduledAt!.substring(0, 10);
      if (!days[day]) days[day] = [];
      days[day].push(p);
    });
  return days;
});
</script>

<template>
  <div class="page-stack">
    <BaseCard title="Publicar ahora" subtitle="Envía un post directamente a Meta">
      <div class="stats-grid" style="grid-template-columns: 2fr 1fr">
        <div class="field" style="margin-bottom: 0">
          <label>Seleccionar post</label>
          <Select v-model="publishPostId" :options="postSelectOptions" option-label="label" option-value="value" placeholder="Seleccionar" class="w-full" />
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Plataforma</label>
          <Select v-model="publishPlatform" :options="platformOptions" option-label="label" option-value="value" class="w-full" />
        </div>
      </div>
      <div style="margin-top: 1rem">
        <BaseButton icon="pi pi-send" :loading="!!postsStore.publishingId" :disabled="!publishPostId" @click="handlePublishNow">
          Publicar ahora
        </BaseButton>
        <Message v-if="publishMessage" :severity="publishSuccess ? 'success' : 'error'" :closable="false" class="w-full" style="margin-top: 1rem">
          {{ publishMessage }}
        </Message>
      </div>
    </BaseCard>

    <BaseCard title="Programar publicación" subtitle="Agenda posts para una fecha y hora">
      <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr))">
        <div class="field" style="margin-bottom: 0">
          <label>Seleccionar post</label>
          <Select v-model="selectedPostId" :options="scheduleSelectOptions" option-label="label" option-value="value" placeholder="Seleccionar" class="w-full" />
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Fecha</label>
          <DatePicker v-model="scheduleDate" date-format="yy-mm-dd" class="w-full" />
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Hora</label>
          <InputText v-model="scheduleTime" type="time" class="w-full" />
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Plataforma</label>
          <Select v-model="platform" :options="platformOptions" option-label="label" option-value="value" class="w-full" />
        </div>
      </div>
      <div style="margin-top: 1rem">
        <BaseButton icon="pi pi-calendar" :loading="postsStore.loading" @click="handleSchedule">Programar</BaseButton>
        <Message v-if="message" severity="success" :closable="false" class="w-full" style="margin-top: 1rem">{{ message }}</Message>
      </div>
    </BaseCard>

    <BaseCard title="Calendario" subtitle="Publicaciones agrupadas por día">
      <div v-if="Object.keys(calendarDays).length === 0" class="empty-state">No hay publicaciones programadas</div>
      <div v-else>
        <div v-for="(posts, day) in calendarDays" :key="day" class="calendar-day">
          <h4 class="calendar-day-title">
            {{ new Date(day + 'T12:00:00').toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long' }) }}
          </h4>
          <Card v-for="post in posts" :key="post.id" style="margin-bottom: 0.75rem">
            <template #content>
              <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem">
                <BaseBadge :label="POST_TYPE_LABELS[post.type]" />
                <BaseBadge :label="POST_STATUS_LABELS[post.status]" color="yellow" />
              </div>
              <p class="line-clamp-3 text-muted" style="margin: 0; font-size: 0.875rem">{{ post.content }}</p>
              <p class="text-muted" style="margin: 0.5rem 0 0; font-size: 0.6875rem">{{ formatDate(post.scheduledAt!) }}</p>
            </template>
          </Card>
        </div>
      </div>
    </BaseCard>

    <BaseCard title="Cola de publicación" subtitle="Posts en espera de envío">
      <div v-if="scheduled.length === 0" class="empty-state">Cola vacía</div>
      <DataTable v-else :value="scheduled" size="small">
        <Column field="scheduledAt" header="Fecha">
          <template #body="{ data }">{{ formatDate(data.scheduledAt) }}</template>
        </Column>
        <Column field="platform" header="Plataforma">
          <template #body="{ data }"><span style="text-transform: capitalize">{{ data.platform }}</span></template>
        </Column>
        <Column header="Estado">
          <template #body="{ data }">
            <BaseBadge :label="data.status" :color="data.status === 'pending' ? 'yellow' : 'green'" />
          </template>
        </Column>
      </DataTable>
    </BaseCard>
  </div>
</template>
