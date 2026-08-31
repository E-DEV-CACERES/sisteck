<script setup lang="ts">
import { ref, onMounted } from 'vue';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import Message from 'primevue/message';
import { useBrandStore } from '@/stores/brand';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type { BrandTone } from '@/types';

const brandStore = useBrandStore();
const saved = ref(false);

const tones: { value: BrandTone; label: string }[] = [
  { value: 'profesional', label: 'Profesional' },
  { value: 'amigable', label: 'Amigable' },
  { value: 'tecnico', label: 'Técnico' },
  { value: 'inspirador', label: 'Inspirador' },
];

onMounted(() => brandStore.fetchBrand());

async function handleSave() {
  if (!brandStore.config) return;
  await brandStore.updateBrand(brandStore.config);
  saved.value = true;
  setTimeout(() => { saved.value = false; }, 3000);
}

function selectTone(tone: BrandTone) {
  if (!brandStore.config) return;
  brandStore.config.tone = tone;
}
</script>

<template>
  <div v-if="brandStore.config" class="page-stack">
    <div class="page-grid-4">
      <BaseCard title="Identidad" subtitle="Nombre y eslogan">
        <div class="field">
          <label for="company">Nombre de la empresa</label>
          <InputText id="company" v-model="brandStore.config.companyName" class="w-full" />
        </div>
        <div class="field" style="margin-bottom: 0">
          <label for="tagline">Eslogan</label>
          <InputText id="tagline" v-model="brandStore.config.tagline" class="w-full" />
        </div>
      </BaseCard>

      <BaseCard title="Tono de voz" subtitle="Personalidad de la marca">
        <div class="field">
          <label>Tono</label>
          <div class="tone-grid">
            <button
              v-for="tone in tones"
              :key="tone.value"
              type="button"
              class="tone-option"
              :class="{ active: brandStore.config.tone === tone.value }"
              @click="selectTone(tone.value)"
            >
              {{ tone.label }}
            </button>
          </div>
        </div>
        <div class="field" style="margin-bottom: 0">
          <label for="voice">Guía de voz</label>
          <Textarea id="voice" v-model="brandStore.config.voiceGuidelines" rows="5" class="w-full" />
        </div>
      </BaseCard>

      <BaseCard title="Colores" subtitle="Paleta corporativa">
        <div class="brand-color-stack">
          <div class="field" style="margin-bottom: 0">
            <label>Primario</label>
            <div class="field-row">
              <input v-model="brandStore.config.primaryColor" type="color" style="width: 2.5rem; height: 2.5rem; border: none; cursor: pointer; flex-shrink: 0" />
              <InputText v-model="brandStore.config.primaryColor" class="w-full" />
            </div>
            <div class="color-swatch" :style="{ backgroundColor: brandStore.config.primaryColor, width: '100%', marginTop: '0.5rem' }">Primario</div>
          </div>
          <div class="field" style="margin-bottom: 0">
            <label>Secundario</label>
            <div class="field-row">
              <input v-model="brandStore.config.secondaryColor" type="color" style="width: 2.5rem; height: 2.5rem; border: none; cursor: pointer; flex-shrink: 0" />
              <InputText v-model="brandStore.config.secondaryColor" class="w-full" />
            </div>
            <div class="color-swatch" :style="{ backgroundColor: brandStore.config.secondaryColor, width: '100%', marginTop: '0.5rem' }">Secundario</div>
          </div>
          <div class="field" style="margin-bottom: 0">
            <label>Acento</label>
            <div class="field-row">
              <input v-model="brandStore.config.accentColor" type="color" style="width: 2.5rem; height: 2.5rem; border: none; cursor: pointer; flex-shrink: 0" />
              <InputText v-model="brandStore.config.accentColor" class="w-full" />
            </div>
            <div class="color-swatch" :style="{ backgroundColor: brandStore.config.accentColor, width: '100%', marginTop: '0.5rem' }">Acento</div>
          </div>
        </div>
      </BaseCard>

      <BaseCard title="Vista previa" subtitle="Así se verá en publicaciones">
        <div class="brand-preview-card">
          <div class="brand-preview" :style="{ borderColor: brandStore.config.primaryColor + '66' }">
            <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem">
              <div
                style="width: 3rem; height: 3rem; border-radius: var(--p-border-radius-lg); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 1.25rem; flex-shrink: 0"
                :style="{ backgroundColor: brandStore.config.primaryColor }"
              >
                {{ brandStore.config.companyName.charAt(0) || 'S' }}
              </div>
              <div style="min-width: 0">
                <h3 style="margin: 0; font-size: 1rem; line-height: 1.3" :style="{ color: brandStore.config.secondaryColor }">
                  {{ brandStore.config.companyName }}
                </h3>
                <p style="margin: 0.125rem 0 0; font-size: 0.8125rem; line-height: 1.4" :style="{ color: brandStore.config.accentColor }">
                  {{ brandStore.config.tagline }}
                </p>
              </div>
            </div>
            <p class="text-muted" style="margin: 0; line-height: 1.6; font-size: 0.8125rem">{{ brandStore.config.voiceGuidelines }}</p>
          </div>
          <BaseButton icon="pi pi-save" :loading="brandStore.loading" fluid @click="handleSave">
            Guardar
          </BaseButton>
          <Message v-if="saved" severity="success" :closable="false">Configuración guardada</Message>
        </div>
      </BaseCard>
    </div>
  </div>
</template>
