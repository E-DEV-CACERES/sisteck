<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useBillingStore } from '@/stores/billing';
import { useAuthStore } from '@/stores/auth';

const billingStore = useBillingStore();
const authStore = useAuthStore();
const router = useRouter();

onMounted(() => billingStore.fetchPlans());

function cta() {
  if (authStore.isAuthenticated) {
    router.push({ name: 'billing' });
    return;
  }
  router.push({ name: 'register' });
}
</script>

<template>
  <section class="pricing-page">
    <div class="pricing-header">
      <h1>Planes simples para equipos que publican en serio</h1>
      <p>Empieza gratis. Escala a Pro cuando necesites más cuota de IA y usuarios.</p>
    </div>

    <div class="pricing-grid">
      <BaseCard
        v-for="plan in billingStore.plans"
        :key="plan.id"
        :title="plan.name"
        :subtitle="plan.priceLabel"
      >
        <ul class="plan-features">
          <li v-for="feature in plan.features" :key="feature">{{ feature }}</li>
        </ul>
        <BaseButton
          v-if="plan.id === 'free'"
          class="mt-3"
          variant="secondary"
          fluid
          @click="router.push({ name: 'register' })"
        >
          Crear cuenta gratis
        </BaseButton>
        <BaseButton
          v-else-if="plan.id === 'pro'"
          class="mt-3"
          fluid
          icon="pi pi-arrow-up"
          @click="cta"
        >
          {{ authStore.isAuthenticated ? 'Ir a facturación' : 'Empezar con Pro' }}
        </BaseButton>
        <p v-else class="text-muted mt-3" style="margin-bottom: 0">Contáctanos para Enterprise</p>
      </BaseCard>
    </div>
  </section>
</template>

<style scoped>
.pricing-page {
  max-width: 960px;
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
}

.pricing-header {
  text-align: center;
  margin-bottom: 2rem;
}

.pricing-header h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(1.75rem, 4vw, 2.25rem);
}

.pricing-header p {
  margin: 0;
  color: var(--p-text-muted-color);
}

.pricing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.plan-features {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
  line-height: 1.6;
}
</style>
