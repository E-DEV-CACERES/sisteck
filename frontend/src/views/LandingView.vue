<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();

function goToApp() {
  if (authStore.isAuthenticated) {
    router.push({ name: 'dashboard' });
    return;
  }
  router.push({ name: 'register' });
}
</script>

<template>
  <section class="landing-hero">
    <div class="landing-hero-content">
      <p class="landing-eyebrow">SaaS para equipos de marketing</p>
      <h1>Gestiona tus redes sociales con IA, en un solo lugar</h1>
      <p class="landing-lead">
        Genera contenido, programa publicaciones y mantén la voz de tu marca.
        Diseñado para empresas en Honduras que quieren crecer en Facebook e Instagram.
      </p>
      <div class="landing-actions">
        <BaseButton icon="pi pi-bolt" @click="goToApp">Empezar gratis</BaseButton>
        <BaseButton variant="secondary" icon="pi pi-tag" @click="router.push({ name: 'pricing' })">
          Ver precios
        </BaseButton>
      </div>
    </div>
    <div class="landing-hero-card">
      <div class="landing-stat">
        <strong>8 tipos</strong>
        <span>de contenido con plantillas</span>
      </div>
      <div class="landing-stat">
        <strong>IA</strong>
        <span>Gemini u OpenAI integrados</span>
      </div>
      <div class="landing-stat">
        <strong>Meta API</strong>
        <span>Publica en Facebook e Instagram</span>
      </div>
    </div>
  </section>

  <section class="landing-features">
    <article class="landing-feature">
      <i class="pi pi-bolt" />
      <h3>Generador con IA</h3>
      <p>Posts, hashtags y sugerencias de horario alineados con tu marca.</p>
    </article>
    <article class="landing-feature">
      <i class="pi pi-calendar" />
      <h3>Calendario editorial</h3>
      <p>Programa y publica automáticamente en el mejor momento.</p>
    </article>
    <article class="landing-feature">
      <i class="pi pi-shield" />
      <h3>Multi-tenant seguro</h3>
      <p>Cada organización con datos aislados, credenciales cifradas y planes por uso.</p>
    </article>
  </section>
</template>
