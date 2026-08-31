<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import ProgressSpinner from 'primevue/progressspinner';
import Message from 'primevue/message';
import ProgressBar from 'primevue/progressbar';
import { useBillingStore } from '@/stores/billing';
import { useAuthStore } from '@/stores/auth';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const billingStore = useBillingStore();
const authStore = useAuthStore();
const route = useRoute();

const isOwner = computed(() => authStore.user?.role === 'owner');
const checkoutSuccess = computed(() => route.query.checkout === 'success');
const checkoutCanceled = computed(() => route.query.checkout === 'canceled');

function usagePercent(used: number, limit: number): number {
  if (limit >= 1_000_000) return 0;
  if (limit <= 0) return 100;
  return Math.min(100, Math.round((used / limit) * 100));
}

function formatLimit(limit: number): string {
  return limit >= 1_000_000 ? 'Ilimitado' : String(limit);
}

onMounted(async () => {
  await Promise.all([billingStore.fetchUsage(), billingStore.fetchPlans()]);
});
</script>

<template>
  <div v-if="billingStore.loading && !billingStore.usage" class="empty-state">
    <ProgressSpinner style="width: 2rem; height: 2rem" />
    <p>Cargando facturación...</p>
  </div>

  <div v-else-if="billingStore.usage" class="page-stack max-w-4xl">
    <Message v-if="checkoutSuccess" severity="success" :closable="false">
      ¡Pago recibido! Tu plan Pro se activará en unos segundos.
    </Message>
    <Message v-if="checkoutCanceled" severity="warn" :closable="false">
      Checkout cancelado. Puedes intentarlo de nuevo cuando quieras.
    </Message>

    <BaseCard
      :title="`Plan ${billingStore.usage.planName}`"
      :subtitle="`Periodo ${billingStore.usage.period} · Estado: ${billingStore.usage.subscriptionStatus}`"
    >
      <div class="page-stack">
        <div>
          <div class="flex justify-content-between align-items-center mb-2">
            <span>Posts IA generados</span>
            <span class="text-muted">
              {{ billingStore.usage.usage.postsGenerated }} / {{ formatLimit(billingStore.usage.limits.postsGenerated) }}
            </span>
          </div>
          <ProgressBar
            :value="usagePercent(billingStore.usage.usage.postsGenerated, billingStore.usage.limits.postsGenerated)"
            :show-value="false"
          />
        </div>
        <div>
          <div class="flex justify-content-between align-items-center mb-2">
            <span>Imágenes IA generadas</span>
            <span class="text-muted">
              {{ billingStore.usage.usage.imagesGenerated }} / {{ formatLimit(billingStore.usage.limits.imagesGenerated) }}
            </span>
          </div>
          <ProgressBar
            :value="usagePercent(billingStore.usage.usage.imagesGenerated, billingStore.usage.limits.imagesGenerated)"
            :show-value="false"
          />
        </div>
        <p class="text-muted" style="margin: 0">
          Publicaciones este mes: {{ billingStore.usage.usage.postsPublished }}
        </p>
      </div>

      <div v-if="isOwner" class="flex gap-2 mt-4 flex-wrap">
        <BaseButton
          v-if="billingStore.usage.canUpgrade && billingStore.usage.stripeConfigured"
          icon="pi pi-arrow-up"
          :loading="billingStore.loading"
          @click="billingStore.startCheckout()"
        >
          Actualizar a Pro
        </BaseButton>
        <BaseButton
          v-if="billingStore.usage.plan === 'pro' && billingStore.usage.stripeConfigured"
          variant="secondary"
          icon="pi pi-credit-card"
          :loading="billingStore.loading"
          @click="billingStore.openPortal()"
        >
          Gestionar suscripción
        </BaseButton>
      </div>
      <p v-else class="text-muted mt-3" style="margin-bottom: 0">
        Solo el propietario puede cambiar el plan.
      </p>
    </BaseCard>

    <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr))">
      <BaseCard
        v-for="plan in billingStore.plans"
        :key="plan.id"
        :title="plan.name"
        :subtitle="plan.priceLabel"
      >
        <ul class="plan-features">
          <li v-for="feature in plan.features" :key="feature">{{ feature }}</li>
        </ul>
        <p
          v-if="billingStore.usage.plan === plan.id"
          class="text-muted"
          style="margin: 0.75rem 0 0; color: var(--p-green-500)"
        >
          Plan actual
        </p>
      </BaseCard>
    </div>

    <Message v-if="!billingStore.usage.stripeConfigured" severity="info" :closable="false">
      Stripe no está configurado en el servidor. Los límites del plan Free siguen activos.
    </Message>
    <Message v-if="billingStore.error" severity="error" :closable="false">{{ billingStore.error }}</Message>
  </div>

  <Message v-else-if="billingStore.error" severity="error" :closable="false">{{ billingStore.error }}</Message>
</template>

<style scoped>
.plan-features {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
  line-height: 1.6;
}
</style>
