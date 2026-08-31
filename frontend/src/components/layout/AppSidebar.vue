<script setup lang="ts">
import { useRoute } from 'vue-router';

const route = useRoute();

const navItems = [
  { name: 'Dashboard', path: '/app', icon: 'pi pi-home', exact: true },
  { name: 'Generador', path: '/app/generador', icon: 'pi pi-bolt' },
  { name: 'Calendario', path: '/app/calendario', icon: 'pi pi-calendar' },
  { name: 'Marca', path: '/app/marca', icon: 'pi pi-palette' },
  { name: 'Plantillas', path: '/app/plantillas', icon: 'pi pi-file' },
  { name: 'Facturación', path: '/app/facturacion', icon: 'pi pi-credit-card' },
  { name: 'Equipo', path: '/app/equipo', icon: 'pi pi-users' },
  { name: 'Configuración', path: '/app/configuracion', icon: 'pi pi-cog' },
];

function isActive(item: { path: string; exact?: boolean }) {
  if (item.exact) return route.path === item.path;
  return route.path === item.path || route.path.startsWith(`${item.path}/`);
}
</script>

<template>
  <aside class="app-sidebar">
    <div class="app-brand">
      <div class="app-brand-logo">S</div>
      <div>
        <h1 class="app-brand-title">Sistek</h1>
        <p class="app-brand-subtitle">Honduras</p>
      </div>
    </div>

    <nav class="app-nav">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="app-nav-link"
        :class="{ active: isActive(item) }"
      >
        <i :class="item.icon" />
        {{ item.name }}
      </router-link>
    </nav>

    <div class="app-sidebar-footer">Redes sociales con IA</div>
  </aside>
</template>
