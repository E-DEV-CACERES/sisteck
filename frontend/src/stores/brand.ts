import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { BrandConfig } from '@/types';
import { brandApi } from '@/services/api';

export const useBrandStore = defineStore('brand', () => {
  const config = ref<BrandConfig | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchBrand() {
    loading.value = true;
    error.value = null;
    try {
      config.value = await brandApi.get();
    } catch {
      error.value = 'No se pudo cargar la configuración de marca';
      console.error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function updateBrand(data: Partial<BrandConfig>) {
    loading.value = true;
    error.value = null;
    try {
      config.value = await brandApi.update(data);
    } catch {
      error.value = 'No se pudo guardar la configuración de marca';
      console.error(error.value);
    } finally {
      loading.value = false;
    }
  }

  return { config, loading, error, fetchBrand, updateBrand };
});
