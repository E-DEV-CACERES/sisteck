import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import App from './App.vue';
import router from './router';
import { SistekPreset } from './theme/sistek-preset';
import { setupApiAuth } from './services/api';
import 'primeicons/primeicons.css';
import './assets/main.css';

const app = createApp(App);

app.use(createPinia());
setupApiAuth();
app.use(router);
app.use(PrimeVue, {
  theme: {
    preset: SistekPreset,
    options: {
      darkModeSelector: false,
    },
  },
});

app.mount('#app');
