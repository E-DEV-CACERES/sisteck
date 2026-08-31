import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { organizationsApi } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import type { OrganizationSummary } from '@/types/organization';

export const useOrganizationStore = defineStore('organization', () => {
  const organizations = ref<OrganizationSummary[]>([]);
  const loading = ref(false);

  const current = computed(() => {
    const authStore = useAuthStore();
    const orgId = authStore.user?.organizationId;
    return organizations.value.find((o) => o.id === orgId) ?? null;
  });

  const needsOnboarding = computed(() => {
    if (current.value) return !current.value.onboardingCompleted;
    return false;
  });

  const hasMultiple = computed(() => organizations.value.length > 1);

  async function fetchOrganizations() {
    loading.value = true;
    try {
      const data = await organizationsApi.list();
      organizations.value = data.organizations;
    } finally {
      loading.value = false;
    }
  }

  async function switchOrganization(organizationId: string) {
    const authStore = useAuthStore();
    loading.value = true;
    try {
      const auth = await organizationsApi.switch(organizationId);
      authStore.applyAuth(auth);
      await fetchOrganizations();
    } finally {
      loading.value = false;
    }
  }

  return {
    organizations,
    loading,
    current,
    needsOnboarding,
    hasMultiple,
    fetchOrganizations,
    switchOrganization,
  };
});
