import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { IntegrationsResponse, MetaIntegrationUpdate, AiIntegrationUpdate } from '@/types';
import { integrationsApi } from '@/services/api';

export const useIntegrationsStore = defineStore('integrations', () => {
  const data = ref<IntegrationsResponse | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchIntegrations() {
    loading.value = true;
    error.value = null;
    try {
      data.value = await integrationsApi.get();
    } catch {
      error.value = 'No se pudieron cargar las integraciones';
    } finally {
      loading.value = false;
    }
  }

  async function saveMeta(payload: MetaIntegrationUpdate) {
    loading.value = true;
    error.value = null;
    try {
      const result = await integrationsApi.updateMeta(payload);
      if (data.value) data.value.meta = result.meta;
      return true;
    } catch {
      error.value = 'No se pudo guardar la integración de Meta';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function saveAi(payload: AiIntegrationUpdate) {
    loading.value = true;
    error.value = null;
    try {
      const result = await integrationsApi.updateAi(payload);
      if (data.value) data.value.ai = result.ai;
      return true;
    } catch {
      error.value = 'No se pudo guardar la configuración de IA';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function disconnectMeta() {
    loading.value = true;
    error.value = null;
    try {
      await integrationsApi.disconnectMeta();
      await fetchIntegrations();
      return true;
    } catch {
      error.value = 'No se pudo desconectar Meta';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function startMetaOAuth(returnTo: 'settings' | 'onboarding' = 'settings') {
    loading.value = true;
    error.value = null;
    try {
      const { url } = await integrationsApi.getMetaConnectUrl(returnTo);
      window.location.href = url;
    } catch {
      error.value = 'No se pudo iniciar la conexión con Meta';
      loading.value = false;
    }
  }

  async function completeMetaOAuthSession(sessionId: string, pageId: string) {
    loading.value = true;
    error.value = null;
    try {
      const result = await integrationsApi.completeMetaOAuthSession(sessionId, pageId);
      if (data.value) data.value.meta = result.meta;
      return true;
    } catch {
      error.value = 'No se pudo completar la conexión con Meta';
      return false;
    } finally {
      loading.value = false;
    }
  }

  return {
    data,
    loading,
    error,
    fetchIntegrations,
    saveMeta,
    saveAi,
    disconnectMeta,
    startMetaOAuth,
    completeMetaOAuthSession,
  };
});
