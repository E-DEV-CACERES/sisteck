<script setup lang="ts">
import { ref, computed } from 'vue';
import Select from 'primevue/select';
import type { Post, Platform } from '@/types';
import { POST_TYPE_LABELS, POST_STATUS_LABELS } from '@/types';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import Card from 'primevue/card';

const props = defineProps<{
  post: Post;
  publishing?: boolean;
}>();

const emit = defineEmits<{
  publish: [postId: string, platform: Platform];
}>();

const platform = ref<Platform>('facebook');

const platformOptions = [
  { label: 'Facebook', value: 'facebook' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'Ambas', value: 'both' },
];

const canPublish = computed(() =>
  ['draft', 'scheduled', 'failed'].includes(props.post.status),
);

const statusColors: Record<string, 'blue' | 'green' | 'yellow' | 'gray' | 'red'> = {
  draft: 'gray',
  scheduled: 'yellow',
  published: 'green',
  failed: 'red',
};

function handlePublish() {
  emit('publish', props.post.id, platform.value);
}
</script>

<template>
  <Card>
    <template #content>
      <div style="display: flex; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem">
        <BaseBadge :label="POST_TYPE_LABELS[post.type]" color="blue" />
        <BaseBadge :label="POST_STATUS_LABELS[post.status]" :color="statusColors[post.status]" />
      </div>
      <p class="line-clamp-3 text-muted" style="margin: 0 0 0.75rem; font-size: 0.875rem">{{ post.content }}</p>
      <div class="hashtag-list">
        <span v-for="tag in post.hashtags.slice(0, 4)" :key="tag" style="font-size: 0.75rem; color: var(--p-primary-color)">{{ tag }}</span>
      </div>
      <p class="text-muted" style="margin: 0; font-size: 0.6875rem">
        {{ new Date(post.createdAt).toLocaleDateString('es-HN', { dateStyle: 'medium' }) }}
      </p>

      <div v-if="canPublish" class="post-card-actions">
        <Select v-model="platform" :options="platformOptions" option-label="label" option-value="value" class="w-full" style="flex: 1; min-width: 120px" />
        <BaseButton variant="secondary" size="sm" :loading="publishing" @click="handlePublish">
          Publicar ahora
        </BaseButton>
      </div>
    </template>
  </Card>
</template>
