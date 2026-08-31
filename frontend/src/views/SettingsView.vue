<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Select from 'primevue/select';
import Message from 'primevue/message';
import ProgressSpinner from 'primevue/progressspinner';
import Checkbox from 'primevue/checkbox';
import { useConfigStore } from '@/stores/config';
import { useIntegrationsStore } from '@/stores/integrations';
import { useAuthStore } from '@/stores/auth';
import { integrationsApi } from '@/services/api';
import type { MetaOAuthPageOption } from '@/types';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const route = useRoute();
const configStore = useConfigStore();
const integrationsStore = useIntegrationsStore();
const authStore = useAuthStore();
const saved = ref(false);
const metaOAuthMessage = ref<string | null>(null);
const metaOAuthError = ref<string | null>(null);
const oauthSessionId = ref<string | null>(null);
const oauthPages = ref<MetaOAuthPageOption[]>([]);
const selectedOAuthPageId = ref('');

const isOwner = computed(() => authStore.user?.role === 'owner');
const canEdit = computed(() => integrationsStore.data?.canEdit ?? false);
const metaOAuthEnabled = computed(() => integrationsStore.data?.meta.oauthEnabled ?? false);

const schedulerForm = reactive({ schedulerCron: '' });

const metaForm = reactive({
  pageAccessToken: '',
  pageId: '',
  igUserId: '',
});

const aiForm = reactive({
  usePlatformKeys: true,
  geminiApiKey: '',
  openaiApiKey: '',
  geminiTextModel: '',
  geminiImageModel: '',
});

const geminiModels = [
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
];

const imageModels = [
  'imagen-4.0-fast-generate-001',
  'imagen-3.0-generate-002',
];

onMounted(async () => {
  await integrationsStore.fetchIntegrations();
  syncIntegrationsForm();
  if (isOwner.value) {
    await configStore.fetchConfig();
    syncSchedulerForm();
  }
  await handleMetaOAuthQuery();
});

async function handleMetaOAuthQuery() {
  if (route.query.meta === 'connected') {
    metaOAuthMessage.value = 'Meta conectado correctamente con OAuth.';
    await integrationsStore.fetchIntegrations();
    syncIntegrationsForm();
  }

  if (route.query.meta === 'error' && typeof route.query.message === 'string') {
    metaOAuthError.value = route.query.message;
  }

  if (typeof route.query.meta_session === 'string') {
    oauthSessionId.value = route.query.meta_session;
    try {
      const session = await integrationsApi.getMetaOAuthSession(oauthSessionId.value);
      oauthPages.value = session.pages;
      selectedOAuthPageId.value = session.pages[0]?.id ?? '';
    } catch {
      metaOAuthError.value = 'La sesión OAuth expiró. Intenta conectar de nuevo.';
    }
  }
}

async function handleMetaOAuthConnect() {
  await integrationsStore.startMetaOAuth('settings');
}

async function handleCompleteOAuthPage() {
  if (!oauthSessionId.value || !selectedOAuthPageId.value) return;
  const ok = await integrationsStore.completeMetaOAuthSession(
    oauthSessionId.value,
    selectedOAuthPageId.value,
  );
  if (!ok) return;
  oauthSessionId.value = null;
  oauthPages.value = [];
  metaOAuthMessage.value = 'Página de Meta conectada correctamente.';
  syncIntegrationsForm();
}

function syncSchedulerForm() {
  if (!configStore.config) return;
  schedulerForm.schedulerCron = configStore.config.schedulerCron;
}

function syncIntegrationsForm() {
  const integrations = integrationsStore.data;
  if (!integrations) return;

  metaForm.pageAccessToken = '';
  metaForm.pageId = integrations.meta.pageId;
  metaForm.igUserId = integrations.meta.igUserId;

  aiForm.usePlatformKeys = integrations.ai.usePlatformKeys;
  aiForm.geminiApiKey = '';
  aiForm.openaiApiKey = '';
  aiForm.geminiTextModel = integrations.ai.geminiTextModel;
  aiForm.geminiImageModel = integrations.ai.geminiImageModel;
}

function providerLabel(provider: string): string {
  if (provider === 'gemini') return 'Google Gemini';
  if (provider === 'openai') return 'OpenAI';
  return 'Modo ejemplo (sin API)';
}

async function handleSaveScheduler() {
  if (!isOwner.value) return;
  const ok = await configStore.updateConfig({ schedulerCron: schedulerForm.schedulerCron });
  if (!ok) return;
  saved.value = true;
  syncSchedulerForm();
  setTimeout(() => { saved.value = false; }, 3000);
}

async function handleSaveIntegrations() {
  if (!canEdit.value) return;

  const metaPayload: Record<string, string> = {
    pageId: metaForm.pageId,
    igUserId: metaForm.igUserId,
  };
  if (metaForm.pageAccessToken.trim()) {
    metaPayload.pageAccessToken = metaForm.pageAccessToken.trim();
  }

  const aiPayload: Record<string, string | boolean> = {
    usePlatformKeys: aiForm.usePlatformKeys,
    geminiTextModel: aiForm.geminiTextModel,
    geminiImageModel: aiForm.geminiImageModel,
  };
  if (aiForm.geminiApiKey.trim()) aiPayload.geminiApiKey = aiForm.geminiApiKey.trim();
  if (aiForm.openaiApiKey.trim()) aiPayload.openaiApiKey = aiForm.openaiApiKey.trim();

  const metaOk = await integrationsStore.saveMeta(metaPayload);
  if (!metaOk) return;
  const aiOk = await integrationsStore.saveAi(aiPayload);
  if (!aiOk) return;

  saved.value = true;
  syncIntegrationsForm();
  setTimeout(() => { saved.value = false; }, 3000);
}

async function handleDisconnectMeta() {
  if (!canEdit.value) return;
  const ok = await integrationsStore.disconnectMeta();
  if (ok) syncIntegrationsForm();
}
</script>

<template>
  <div v-if="integrationsStore.loading && !integrationsStore.data" class="empty-state">
    <ProgressSpinner style="width: 2rem; height: 2rem" />
    <p>Cargando configuración...</p>
  </div>

  <div v-else-if="integrationsStore.data" class="page-stack max-w-3xl">
    <Message v-if="metaOAuthMessage" severity="success" :closable="false">{{ metaOAuthMessage }}</Message>
    <Message v-if="metaOAuthError" severity="error" :closable="false">{{ metaOAuthError }}</Message>

    <BaseCard v-if="oauthPages.length" title="Selecciona tu página de Facebook">
      <div class="page-stack">
        <div class="field">
          <label>Página</label>
          <Select
            v-model="selectedOAuthPageId"
            :options="oauthPages"
            option-label="name"
            option-value="id"
            class="w-full"
          />
        </div>
        <BaseButton
          icon="pi pi-check"
          :loading="integrationsStore.loading"
          @click="handleCompleteOAuthPage"
        >
          Conectar esta página
        </BaseButton>
      </div>
    </BaseCard>

    <BaseCard title="Estado de integraciones" subtitle="Configuración de tu organización">
      <div class="status-grid">
        <div class="status-box">
          <p class="status-box-label">Proveedor IA</p>
          <p class="status-box-value">{{ providerLabel(integrationsStore.data.ai.provider) }}</p>
          <p class="text-muted" style="margin: 0.25rem 0 0; font-size: 0.75rem; font-family: monospace">
            {{ integrationsStore.data.ai.textModel }}
          </p>
        </div>
        <div class="status-box">
          <p class="status-box-label">Meta Graph API</p>
          <p
            class="status-box-value"
            :style="{ color: integrationsStore.data.meta.connected ? 'var(--p-green-500)' : 'var(--p-orange-500)' }"
          >
            {{ integrationsStore.data.meta.connected ? 'Conectada' : 'No conectada' }}
          </p>
        </div>
        <div v-if="integrationsStore.data.ai.usePlatformKeys" class="status-box" style="grid-column: 1 / -1">
          <p class="status-box-label">Claves de plataforma</p>
          <p class="text-muted" style="margin: 0">Usando las claves globales de Sistek (plan Free)</p>
        </div>
      </div>
    </BaseCard>

    <BaseCard v-if="isOwner" title="Scheduler del sistema" subtitle="Solo el propietario puede modificar el cron global">
      <div class="field">
        <label for="cron">SCHEDULER_CRON</label>
        <InputText
          id="cron"
          v-model="schedulerForm.schedulerCron"
          class="w-full"
          placeholder="* * * * *"
          style="font-family: monospace"
        />
        <small class="text-muted">Ejemplo: */5 * * * * cada 5 minutos</small>
      </div>
      <BaseButton class="mt-3" icon="pi pi-save" :loading="configStore.loading" @click="handleSaveScheduler">
        Guardar scheduler
      </BaseButton>
    </BaseCard>

    <BaseCard title="Google Gemini" subtitle="Generación de texto e imágenes con IA">
      <div v-if="canEdit" class="field flex align-items-center gap-2">
        <Checkbox v-model="aiForm.usePlatformKeys" input-id="platform-keys" :binary="true" />
        <label for="platform-keys">Usar claves de la plataforma Sistek</label>
      </div>
      <template v-if="canEdit && !aiForm.usePlatformKeys">
        <div class="field">
          <label for="gemini-key">GEMINI_API_KEY</label>
          <Password
            id="gemini-key"
            v-model="aiForm.geminiApiKey"
            :feedback="false"
            toggle-mask
            class="w-full"
            input-class="w-full"
            :placeholder="integrationsStore.data.ai.geminiApiKeyConfigured
              ? `Configurada: ${integrationsStore.data.ai.geminiApiKey}`
              : 'Pega tu clave de AI Studio'"
          />
          <small class="text-muted">Deja vacío para mantener la clave actual</small>
        </div>
        <div class="field">
          <label for="openai-key">OPENAI_API_KEY (alternativa)</label>
          <Password
            id="openai-key"
            v-model="aiForm.openaiApiKey"
            :feedback="false"
            toggle-mask
            class="w-full"
            input-class="w-full"
            :placeholder="integrationsStore.data.ai.openaiApiKeyConfigured
              ? `Configurada: ${integrationsStore.data.ai.openaiApiKey}`
              : 'sk-...'"
          />
        </div>
      </template>
      <p v-else-if="!canEdit" class="text-muted">Solo el propietario o administrador puede editar las claves de IA.</p>
      <div v-if="canEdit" class="stats-grid" style="grid-template-columns: 1fr 1fr">
        <div class="field">
          <label>Modelo de texto</label>
          <Select v-model="aiForm.geminiTextModel" :options="geminiModels" class="w-full" />
        </div>
        <div class="field">
          <label>Modelo de imagen</label>
          <Select v-model="aiForm.geminiImageModel" :options="imageModels" class="w-full" />
        </div>
      </div>
    </BaseCard>

    <BaseCard title="Meta Graph API" subtitle="Facebook e Instagram de tu organización">
      <template v-if="canEdit">
        <div v-if="metaOAuthEnabled" class="mb-3">
          <BaseButton
            icon="pi pi-facebook"
            :loading="integrationsStore.loading"
            @click="handleMetaOAuthConnect"
          >
            Conectar con Facebook (OAuth)
          </BaseButton>
          <p class="text-muted" style="margin: 0.5rem 0 0">Recomendado — autoriza sin copiar tokens manualmente.</p>
        </div>

        <p class="text-muted">O ingresa el token manualmente:</p>
        <div class="field">
          <label for="meta-token">Token de página</label>
          <Password
            id="meta-token"
            v-model="metaForm.pageAccessToken"
            :feedback="false"
            toggle-mask
            class="w-full"
            input-class="w-full"
            :placeholder="integrationsStore.data.meta.pageAccessTokenConfigured
              ? `Configurado: ${integrationsStore.data.meta.pageAccessToken}`
              : 'Token de página'"
          />
        </div>
        <div class="stats-grid" style="grid-template-columns: 1fr 1fr">
          <div class="field">
            <label for="page-id">ID de página</label>
            <InputText id="page-id" v-model="metaForm.pageId" class="w-full" placeholder="ID de la página" />
          </div>
          <div class="field">
            <label for="ig-id">ID Instagram Business</label>
            <InputText id="ig-id" v-model="metaForm.igUserId" class="w-full" placeholder="ID Instagram Business" />
          </div>
        </div>
        <BaseButton
          v-if="integrationsStore.data.meta.pageAccessTokenConfigured"
          variant="danger"
          class="mt-2"
          icon="pi pi-times"
          :loading="integrationsStore.loading"
          @click="handleDisconnectMeta"
        >
          Desconectar Meta
        </BaseButton>
      </template>
      <p v-else class="text-muted">Solo el propietario o administrador puede configurar Meta.</p>
    </BaseCard>

    <Message severity="info" :closable="false">
      Los secretos se guardan cifrados por organización. Ya no se escriben en backend/.env desde esta pantalla.
    </Message>

    <BaseButton
      v-if="canEdit"
      icon="pi pi-save"
      :loading="integrationsStore.loading"
      @click="handleSaveIntegrations"
    >
      Guardar integraciones
    </BaseButton>

    <Message v-if="saved" severity="success" :closable="false">Configuración guardada</Message>
    <Message v-if="integrationsStore.error" severity="error" :closable="false">{{ integrationsStore.error }}</Message>
    <Message v-if="configStore.error" severity="error" :closable="false">{{ configStore.error }}</Message>
  </div>

  <Message v-else-if="integrationsStore.error" severity="error" :closable="false">{{ integrationsStore.error }}</Message>
</template>
