<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Select from 'primevue/select';
import Tag from 'primevue/tag';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useAuthStore } from '@/stores/auth';
import { useOrganizationStore } from '@/stores/organization';
import type { OrganizationSummary } from '@/types/organization';

defineEmits<{ logout: [] }>();

const route = useRoute();
const authStore = useAuthStore();
const orgStore = useOrganizationStore();

const orgOptions = computed(() =>
  orgStore.organizations.map((org: OrganizationSummary) => ({
    label: org.name,
    value: org.id,
  })),
);

const selectedOrgId = computed({
  get: () => authStore.user?.organizationId ?? null,
  set: async (orgId: string | null) => {
    if (!orgId || orgId === authStore.user?.organizationId) return;
    await orgStore.switchOrganization(orgId);
  },
});

onMounted(() => {
  if (authStore.isAuthenticated) {
    orgStore.fetchOrganizations();
  }
});
</script>

<template>
  <header class="app-header">
    <div>
      <h2 class="app-header-title">{{ route.meta.title }}</h2>
      <p class="app-header-subtitle">
        <Select
          v-if="orgStore.hasMultiple"
          v-model="selectedOrgId"
          :options="orgOptions"
          option-label="label"
          option-value="value"
          class="org-select"
          placeholder="Organización"
        />
        <span v-else>{{ authStore.user?.organizationName ?? 'Sistek Honduras' }}</span>
      </p>
    </div>
    <div class="app-header-actions">
      <Tag severity="success" value="En línea" icon="pi pi-circle-fill" />
      <BaseButton variant="secondary" size="sm" icon="pi pi-sign-out" @click="$emit('logout')">
        Salir
      </BaseButton>
    </div>
  </header>
</template>

<style scoped>
.org-select {
  min-width: 200px;
}
</style>
