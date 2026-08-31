import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AppConfig, AppConfigStatus, AppConfigUpdate } from '@/types';
import { configApi } from '@/services/api';

export const useConfigStore = defineStore('config', () => {
  const config = ref<AppConfig | null>(null);
  const status = ref<AppConfigStatus | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchConfig() {
    loading.value = true;
    error.value = null;
    try {
      const response = await configApi.get();
      config.value = response.config;
      status.value = response.status;
    } catch {
      error.value = 'No se pudo cargar la configuración del sistema';
      console.error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function updateConfig(data: AppConfigUpdate) {
    loading.value = true;
    error.value = null;
    try {
      const response = await configApi.update(data);
      config.value = response.config;
      status.value = response.status;
      return true;
    } catch {
      error.value = 'No se pudo guardar la configuración del sistema';
      console.error(error.value);
      return false;
    } finally {
      loading.value = false;
    }
  }

  return { config, status, loading, error, fetchConfig, updateConfig };
});
