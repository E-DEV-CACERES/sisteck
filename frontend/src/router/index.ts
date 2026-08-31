import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useOrganizationStore } from '@/stores/organization';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/MarketingLayout.vue'),
      meta: { public: true },
      children: [
        { path: '', name: 'landing', component: () => import('@/views/LandingView.vue'), meta: { title: 'Inicio' } },
        { path: 'pricing', name: 'pricing', component: () => import('@/views/PricingView.vue'), meta: { title: 'Precios' } },
      ],
    },
    {
      path: '/login',
      component: () => import('@/layouts/AuthLayout.vue'),
      meta: { guest: true, title: 'Iniciar sesión' },
      children: [
        { path: '', name: 'login', component: () => import('@/views/LoginView.vue') },
      ],
    },
    {
      path: '/register',
      component: () => import('@/layouts/AuthLayout.vue'),
      meta: { guest: true, title: 'Registro' },
      children: [
        { path: '', name: 'register', component: () => import('@/views/RegisterView.vue') },
      ],
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('@/views/OnboardingView.vue'),
      meta: { requiresAuth: true, title: 'Configuración inicial' },
    },
    {
      path: '/app',
      component: () => import('@/layouts/AppLayout.vue'),
      meta: { requiresAuth: true, requiresOnboarding: true },
      children: [
        { path: '', name: 'dashboard', component: () => import('@/views/DashboardView.vue'), meta: { title: 'Dashboard' } },
        { path: 'generador', name: 'generator', component: () => import('@/views/GeneratorView.vue'), meta: { title: 'Generador' } },
        { path: 'calendario', name: 'calendar', component: () => import('@/views/CalendarView.vue'), meta: { title: 'Calendario' } },
        { path: 'marca', name: 'brand', component: () => import('@/views/BrandView.vue'), meta: { title: 'Marca' } },
        { path: 'plantillas', name: 'templates', component: () => import('@/views/TemplatesView.vue'), meta: { title: 'Plantillas' } },
        { path: 'configuracion', name: 'settings', component: () => import('@/views/SettingsView.vue'), meta: { title: 'Configuración' } },
        { path: 'facturacion', name: 'billing', component: () => import('@/views/BillingView.vue'), meta: { title: 'Facturación' } },
        { path: 'equipo', name: 'team', component: () => import('@/views/TeamView.vue'), meta: { title: 'Equipo' } },
      ],
    },
    { path: '/generador', redirect: '/app/generador' },
    { path: '/calendario', redirect: '/app/calendario' },
    { path: '/marca', redirect: '/app/marca' },
    { path: '/plantillas', redirect: '/app/plantillas' },
    { path: '/configuracion', redirect: '/app/configuracion' },
    { path: '/facturacion', redirect: '/app/facturacion' },
  ],
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  if (!authStore.initialized) {
    await authStore.initialize();
  }

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const isGuest = to.matched.some((record) => record.meta.guest);
  const isPublic = to.matched.some((record) => record.meta.public);

  if (requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (isGuest && authStore.isAuthenticated) {
    return { name: 'dashboard' };
  }

  if (authStore.isAuthenticated && isPublic && to.name === 'landing') {
    const orgStore = useOrganizationStore();
    await orgStore.fetchOrganizations();
    if (orgStore.needsOnboarding) return { name: 'onboarding' };
    return { name: 'dashboard' };
  }

  if (authStore.isAuthenticated && to.name !== 'onboarding') {
    const orgStore = useOrganizationStore();
    if (!orgStore.organizations.length) {
      await orgStore.fetchOrganizations();
    }
    const requiresOnboarding = to.matched.some((record) => record.meta.requiresOnboarding);
    if (orgStore.needsOnboarding && requiresOnboarding) {
      return { name: 'onboarding' };
    }
    if (to.name === 'onboarding' && !orgStore.needsOnboarding) {
      return { name: 'dashboard' };
    }
  }

  return true;
});

router.afterEach((to) => {
  const title = [...to.matched].reverse().find((r) => r.meta.title)?.meta.title;
  document.title = `${title ?? 'Sistek'} — Sistek Honduras`;
});

export default router;
