import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Analytics } from '@/types';
import { analyticsApi } from '@/services/api';

export const useAnalyticsStore = defineStore('analytics', () => {
  const data = ref<Analytics | null>(null);
  const loading = ref(false);

  async function fetchAnalytics() {
    loading.value = true;
    try {
      data.value = await analyticsApi.get();
    } finally {
      loading.value = false;
    }
  }

  return { data, loading, fetchAnalytics };
});
