<script setup lang="ts">
import type { BrandConfig } from '@/types';

defineProps<{
  content: string;
  hashtags: string[];
  imageUrl?: string;
  brand?: BrandConfig | null;
}>();
</script>

<template>
  <div class="post-preview">
    <div class="post-preview-header">
      <div
        class="post-preview-avatar"
        :style="{ backgroundColor: brand?.primaryColor ?? '#0066CC' }"
      >S</div>
      <div>
        <p style="margin: 0; font-weight: 600; font-size: 0.875rem">{{ brand?.companyName ?? 'Sistek Honduras' }}</p>
        <p class="text-muted" style="margin: 0.125rem 0 0; font-size: 0.75rem">Ahora · Público</p>
      </div>
    </div>

    <img v-if="imageUrl" :src="imageUrl" alt="Imagen del post" class="image-preview" style="width: 100%; max-height: 20rem; border-radius: 0" />

    <div class="post-preview-body">{{ content }}</div>

    <div class="post-preview-tags">
      <span v-for="tag in hashtags" :key="tag" class="text-muted" style="font-size: 0.75rem; color: var(--p-primary-color)">{{ tag }}</span>
    </div>

    <div class="post-preview-footer">
      <span>Me gusta</span>
      <span>Comentar</span>
      <span>Compartir</span>
    </div>
  </div>
</template>
