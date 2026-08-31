<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import Select from 'primevue/select';
import Chip from 'primevue/chip';
import Divider from 'primevue/divider';
import ProgressSpinner from 'primevue/progressspinner';
import { templatesApi } from '@/services/api';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import { POST_TYPE_LABELS, type Template, type PostType } from '@/types';

const templates = ref<Template[]>([]);
const selectedType = ref<PostType | ''>('');
const expandedId = ref<string | null>(null);
const loading = ref(false);

const filterOptions = computed(() => [
  { label: 'Todos los tipos', value: '' },
  ...(Object.entries(POST_TYPE_LABELS) as [PostType, string][]).map(([value, label]) => ({ value, label })),
]);

onMounted(() => loadTemplates());

async function loadTemplates() {
  loading.value = true;
  try {
    templates.value = await templatesApi.getAll(selectedType.value || undefined);
  } finally {
    loading.value = false;
  }
}

function toggleExpand(id: string) {
  expandedId.value = expandedId.value === id ? null : id;
}
</script>

<template>
  <div class="page-stack">
    <div class="field-row">
      <label>Filtrar</label>
      <Select
        v-model="selectedType"
        :options="filterOptions"
        option-label="label"
        option-value="value"
        style="min-width: 220px"
        @change="loadTemplates"
      />
    </div>

    <div v-if="loading" class="empty-state">
      <ProgressSpinner style="width: 2rem; height: 2rem" />
      <p>Cargando plantillas...</p>
    </div>

    <div v-else class="page-grid-2">
      <BaseCard
        v-for="tpl in templates"
        :key="tpl.id"
        class="template-card"
        @click="toggleExpand(tpl.id)"
      >
        <div style="display: flex; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.5rem">
          <h3 style="margin: 0">{{ tpl.name }}</h3>
          <BaseBadge :label="POST_TYPE_LABELS[tpl.type]" />
        </div>
        <p class="text-muted" style="margin: 0 0 1rem">{{ tpl.description }}</p>
        <div class="template-meta">
          <span>{{ tpl.bestTime }}</span>
          <span>·</span>
          <span>{{ tpl.cta }}</span>
        </div>

        <template v-if="expandedId === tpl.id">
          <Divider />
          <div class="field">
            <label>Tono</label>
            <p class="text-muted" style="margin: 0">{{ tpl.tone }}</p>
          </div>
          <div class="field">
            <label>Hashtags sugeridos</label>
            <div class="hashtag-list">
              <Chip v-for="tag in tpl.suggestedHashtags" :key="tag" :label="tag" />
            </div>
          </div>
          <div class="field">
            <label>Ejemplos</label>
            <div v-for="(example, i) in tpl.examples" :key="i" class="example-box">{{ example }}</div>
          </div>
          <router-link
            :to="{ name: 'generator', query: { template: tpl.id } }"
            style="color: var(--p-primary-color); font-size: 0.875rem"
            @click.stop
          >
            Usar en el generador →
          </router-link>
        </template>
      </BaseCard>
    </div>
  </div>
</template>
