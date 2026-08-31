import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { PlanDefinition, UsageSummary } from '@/types';
import { billingApi } from '@/services/api';

export const useBillingStore = defineStore('billing', () => {
  const plans = ref<PlanDefinition[]>([]);
  const usage = ref<UsageSummary | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchPlans() {
    try {
      const data = await billingApi.getPlans();
      plans.value = data.plans;
    } catch {
      error.value = 'No se pudieron cargar los planes';
    }
  }

  async function fetchUsage() {
    loading.value = true;
    error.value = null;
    try {
      usage.value = await billingApi.getUsage();
    } catch {
      error.value = 'No se pudo cargar el uso del plan';
    } finally {
      loading.value = false;
    }
  }

  async function startCheckout() {
    loading.value = true;
    error.value = null;
    try {
      const { url } = await billingApi.checkout();
      window.location.href = url;
      return true;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'No se pudo iniciar el checkout';
      return false;
    } finally {
      loading.value = false;
    }
  }

  async function openPortal() {
    loading.value = true;
    error.value = null;
    try {
      const { url } = await billingApi.portal();
      window.location.href = url;
      return true;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'No se pudo abrir el portal de facturación';
      return false;
    } finally {
      loading.value = false;
    }
  }

  return { plans, usage, loading, error, fetchPlans, fetchUsage, startCheckout, openPortal };
});
