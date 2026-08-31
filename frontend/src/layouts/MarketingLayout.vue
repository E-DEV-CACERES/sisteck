<template>
  <div class="marketing-shell">
    <header class="marketing-header">
      <router-link to="/" class="marketing-brand">
        <span class="marketing-logo">S</span>
        <span>Sistek Honduras</span>
      </router-link>
      <nav class="marketing-nav">
        <router-link to="/pricing">Precios</router-link>
        <router-link to="/login">Iniciar sesión</router-link>
        <router-link to="/register" class="marketing-cta-link">Empezar gratis</router-link>
      </nav>
    </header>
    <main class="marketing-main">
      <router-view />
    </main>
    <footer class="marketing-footer">
      <p>© {{ new Date().getFullYear() }} Sistek Honduras — Gestión de redes sociales con IA</p>
    </footer>
  </div>
</template>
