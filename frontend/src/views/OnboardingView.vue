<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Select from 'primevue/select';
import Message from 'primevue/message';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { brandApi, integrationsApi, organizationsApi } from '@/services/api';
import { useOrganizationStore } from '@/stores/organization';
import { useIntegrationsStore } from '@/stores/integrations';
import type { MetaOAuthPageOption } from '@/types';

const router = useRouter();
const route = useRoute();
const orgStore = useOrganizationStore();
const integrationsStore = useIntegrationsStore();
const step = ref(1);
const loading = ref(false);
const error = ref('');
const metaOAuthEnabled = ref(false);
const oauthSessionId = ref<string | null>(null);
const oauthPages = ref<MetaOAuthPageOption[]>([]);
const selectedOAuthPageId = ref('');

const brandForm = reactive({
  companyName: '',
  tagline: '',
  primaryColor: '#0066CC',
});

const metaForm = reactive({
  pageAccessToken: '',
  pageId: '',
  igUserId: '',
});

onMounted(async () => {
  try {
    const brand = await brandApi.get();
    brandForm.companyName = brand.companyName;
    brandForm.tagline = brand.tagline;
    brandForm.primaryColor = brand.primaryColor;
  } catch {
    // usar valores por defecto
  }

  try {
    const integrations = await integrationsApi.get();
    metaOAuthEnabled.value = integrations.meta.oauthEnabled;
  } catch {
    metaOAuthEnabled.value = false;
  }

  if (route.query.meta === 'connected') {
    step.value = 3;
  }

  if (typeof route.query.meta_session === 'string') {
    oauthSessionId.value = route.query.meta_session;
    step.value = 2;
    try {
      const session = await integrationsApi.getMetaOAuthSession(oauthSessionId.value);
      oauthPages.value = session.pages;
      selectedOAuthPageId.value = session.pages[0]?.id ?? '';
    } catch {
      error.value = 'La sesión OAuth expiró. Intenta conectar de nuevo.';
    }
  }
});

async function saveBrand() {
  loading.value = true;
  error.value = '';
  try {
    await brandApi.update({
      companyName: brandForm.companyName,
      tagline: brandForm.tagline,
      primaryColor: brandForm.primaryColor,
    });
    step.value = 2;
  } catch {
    error.value = 'No se pudo guardar la marca';
  } finally {
    loading.value = false;
  }
}

async function connectMetaOAuth() {
  await integrationsStore.startMetaOAuth('onboarding');
}

async function completeOAuthPage() {
  if (!oauthSessionId.value || !selectedOAuthPageId.value) return;
  loading.value = true;
  error.value = '';
  try {
    await integrationsStore.completeMetaOAuthSession(oauthSessionId.value, selectedOAuthPageId.value);
    oauthSessionId.value = null;
    oauthPages.value = [];
    step.value = 3;
  } catch {
    error.value = integrationsStore.error ?? 'No se pudo conectar Meta';
  } finally {
    loading.value = false;
  }
}

async function saveMeta(skip = false) {
  loading.value = true;
  error.value = '';
  try {
    if (!skip && metaForm.pageAccessToken.trim()) {
      await integrationsApi.updateMeta({
        pageAccessToken: metaForm.pageAccessToken,
        pageId: metaForm.pageId,
        igUserId: metaForm.igUserId,
      });
    }
    step.value = 3;
  } catch {
    error.value = 'No se pudo conectar Meta';
  } finally {
    loading.value = false;
  }
}

async function finish() {
  loading.value = true;
  error.value = '';
  try {
    await organizationsApi.completeOnboarding();
    await orgStore.fetchOrganizations();
    await router.push({ name: 'generator' });
  } catch {
    error.value = 'No se pudo finalizar el onboarding';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="onboarding-page">
    <BaseCard title="Configura tu espacio de trabajo" subtitle="3 pasos rápidos para tu primera publicación">
      <div class="onboarding-steps">
        <span :class="{ active: step >= 1 }">1. Marca</span>
        <span :class="{ active: step >= 2 }">2. Meta</span>
        <span :class="{ active: step >= 3 }">3. Listo</span>
      </div>

      <form v-if="step === 1" class="page-stack" @submit.prevent="saveBrand">
        <div class="field">
          <label>Nombre de la empresa</label>
          <InputText v-model="brandForm.companyName" class="w-full" required />
        </div>
        <div class="field">
          <label>Eslogan</label>
          <InputText v-model="brandForm.tagline" class="w-full" />
        </div>
        <div class="field">
          <label>Color principal</label>
          <InputText v-model="brandForm.primaryColor" class="w-full" />
        </div>
        <BaseButton type="submit" icon="pi pi-arrow-right" :loading="loading">Continuar</BaseButton>
      </form>

      <div v-else-if="step === 2" class="page-stack">
        <p class="text-muted">Opcional: conecta tu página de Facebook para publicar directamente.</p>

        <BaseButton
          v-if="metaOAuthEnabled && !oauthPages.length"
          icon="pi pi-facebook"
          :loading="integrationsStore.loading"
          @click="connectMetaOAuth"
        >
          Conectar con Facebook (OAuth)
        </BaseButton>

        <div v-if="oauthPages.length" class="page-stack">
          <div class="field">
            <label>Selecciona tu página</label>
            <Select
              v-model="selectedOAuthPageId"
              :options="oauthPages"
              option-label="name"
              option-value="id"
              class="w-full"
            />
          </div>
          <BaseButton icon="pi pi-check" :loading="loading" @click="completeOAuthPage">
            Usar esta página
          </BaseButton>
        </div>

        <p v-if="metaOAuthEnabled" class="text-muted">O ingresa el token manualmente:</p>
        <div class="field">
          <label>Token de página</label>
          <Password v-model="metaForm.pageAccessToken" :feedback="false" toggle-mask class="w-full" input-class="w-full" />
        </div>
        <div class="field">
          <label>ID de página</label>
          <InputText v-model="metaForm.pageId" class="w-full" />
        </div>
        <div class="field">
          <label>ID Instagram Business</label>
          <InputText v-model="metaForm.igUserId" class="w-full" />
        </div>
        <div class="flex gap-2 flex-wrap">
          <BaseButton icon="pi pi-link" :loading="loading" @click="saveMeta(false)">Guardar token manual</BaseButton>
          <BaseButton variant="secondary" @click="saveMeta(true)">Omitir por ahora</BaseButton>
        </div>
      </div>

      <div v-else class="page-stack">
        <Message severity="success" :closable="false">
          ¡Todo listo! Ya puedes generar tu primer post con IA.
        </Message>
        <BaseButton icon="pi pi-bolt" :loading="loading" @click="finish">Ir al generador</BaseButton>
      </div>

      <Message v-if="error" severity="error" :closable="false" class="mt-3">{{ error }}</Message>
    </BaseCard>
  </div>
</template>

<style scoped>
.onboarding-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  background: var(--p-surface-ground);
}

.onboarding-steps {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.onboarding-steps .active {
  color: var(--p-primary-color);
  font-weight: 600;
}
</style>
