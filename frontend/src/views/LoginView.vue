<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Message from 'primevue/message';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useAuthStore } from '@/stores/auth';
import { useOrganizationStore } from '@/stores/organization';
import { teamApi } from '@/services/api';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const orgStore = useOrganizationStore();

const email = ref('');
const password = ref('');
const localError = ref('');

async function handleSubmit() {
  localError.value = '';
  try {
    await authStore.login({ email: email.value, password: password.value });

    const inviteToken = typeof route.query.invite === 'string' ? route.query.invite : '';
    if (inviteToken) {
      const auth = await teamApi.acceptInvitation(inviteToken);
      authStore.applyAuth(auth);
      await orgStore.fetchOrganizations();
      await router.push('/app');
      return;
    }

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/app';
    await router.push(redirect);
  } catch (e: unknown) {
    const err = e as { response?: { data?: { error?: string } } };
    localError.value = err.response?.data?.error ?? authStore.error ?? 'Credenciales inválidas';
  }
}
</script>

<template>
  <BaseCard title="Iniciar sesión" subtitle="Accede a tu cuenta de Sistek">
      <form class="auth-form" @submit.prevent="handleSubmit">
        <div class="field">
          <label for="email">Correo electrónico</label>
          <InputText
            id="email"
            v-model="email"
            type="email"
            autocomplete="email"
            class="w-full"
            required
          />
        </div>

        <div class="field">
          <label for="password">Contraseña</label>
          <Password
            id="password"
            v-model="password"
            :feedback="false"
            toggle-mask
            autocomplete="current-password"
            class="w-full"
            input-class="w-full"
            required
          />
        </div>

        <Message
          v-if="localError"
          severity="error"
          :closable="false"
          class="w-full"
        >
          {{ localError }}
        </Message>

        <BaseButton
          type="submit"
          icon="pi pi-sign-in"
          :loading="authStore.loading"
          fluid
        >
          Entrar
        </BaseButton>

        <p class="auth-footer">
          ¿No tienes cuenta?
          <router-link to="/register">Regístrate</router-link>
        </p>
      </form>
    </BaseCard>
</template>
