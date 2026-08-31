<script setup lang="ts">
import { ref, onMounted } from 'vue';
import Message from 'primevue/message';
import ProgressBar from 'primevue/progressbar';
import { useAnalyticsStore } from '@/stores/analytics';
import { usePostsStore } from '@/stores/posts';
import BaseCard from '@/components/ui/BaseCard.vue';
import PostCard from '@/components/posts/PostCard.vue';
import { POST_TYPE_LABELS } from '@/types';
import type { Platform } from '@/types';

const analyticsStore = useAnalyticsStore();
const postsStore = usePostsStore();
const publishMessage = ref('');
const publishSuccess = ref(false);

onMounted(() => {
  analyticsStore.fetchAnalytics();
  postsStore.fetchPosts();
});

async function handlePublish(postId: string, platform: Platform) {
  publishMessage.value = '';
  try {
    await postsStore.publishPost(postId, platform);
    publishSuccess.value = true;
    publishMessage.value = '¡Publicado exitosamente en Meta!';
    await analyticsStore.fetchAnalytics();
  } catch {
    publishSuccess.value = false;
    publishMessage.value = postsStore.publishError ?? 'Error al publicar';
  }
  setTimeout(() => { publishMessage.value = ''; }, 4000);
}
</script>

<template>
  <div class="page-stack">
    <div class="page-grid-2">
      <BaseCard title="Hashtags populares" subtitle="Los más usados en tus publicaciones">
        <div class="page-stack">
          <div
            v-for="item in analyticsStore.data?.topHashtags ?? []"
            :key="item.tag"
            style="display: flex; align-items: center; gap: 1rem"
          >
            <span style="font-size: 0.875rem; font-weight: 500; color: var(--p-primary-color); min-width: 120px">{{ item.tag }}</span>
            <ProgressBar :value="Math.min(100, item.count * 10)" :show-value="false" style="flex: 1; height: 6px" />
            <span class="text-muted" style="font-size: 0.75rem; width: 1rem">{{ item.count }}</span>
          </div>
        </div>
      </BaseCard>

      <BaseCard title="Posts por tipo" subtitle="Distribución de contenido">
        <div
          v-for="(count, type) in analyticsStore.data?.postsByType ?? {}"
          :key="type"
          style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--p-content-border-color)"
        >
          <span class="text-muted">{{ POST_TYPE_LABELS[type as keyof typeof POST_TYPE_LABELS] ?? type }}</span>
          <strong>{{ count }}</strong>
        </div>
      </BaseCard>
    </div>

    <BaseCard title="Posts recientes" subtitle="Últimas publicaciones y borradores">
      <Message v-if="publishMessage" :severity="publishSuccess ? 'success' : 'error'" :closable="false" class="w-full" style="margin-bottom: 1rem">
        {{ publishMessage }}
      </Message>
      <div v-if="postsStore.posts.length === 0" class="empty-state">
        <p>No hay posts aún</p>
        <router-link to="/app/generador" style="color: var(--p-primary-color)">Crear tu primer post →</router-link>
      </div>
      <div v-else class="stats-grid">
        <PostCard
          v-for="post in postsStore.posts.slice(0, 6)"
          :key="post.id"
          :post="post"
          :publishing="postsStore.publishingId === post.id"
          @publish="handlePublish"
        />
      </div>
    </BaseCard>
  </div>
</template>
