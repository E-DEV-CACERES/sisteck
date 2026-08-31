<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Message from 'primevue/message';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useAuthStore } from '@/stores/auth';
import { useOrganizationStore } from '@/stores/organization';
import { teamApi } from '@/services/api';
import type { InvitePreview } from '@/types/team';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const orgStore = useOrganizationStore();

const name = ref('');
const organizationName = ref('');
const email = ref('');
const password = ref('');
const localError = ref('');
const inviteToken = ref('');
const invitePreview = ref<InvitePreview | null>(null);
const loadingPreview = ref(false);

const PASSWORD_HINT = 'Mínimo 8 caracteres, con mayúscula, minúscula y número.';

async function loadInvitePreview(token: string) {
  loadingPreview.value = true;
  try {
    invitePreview.value = await teamApi.previewInvite(token);
    if (invitePreview.value && !invitePreview.value.expired) {
      email.value = invitePreview.value.email;
    }
  } catch {
    localError.value = 'Invitación no válida o expirada';
  } finally {
    loadingPreview.value = false;
  }
}

async function handleSubmit() {
  localError.value = '';
  try {
    await authStore.register({
      name: name.value,
      email: email.value,
      password: password.value,
      organizationName: inviteToken.value ? undefined : organizationName.value || undefined,
      inviteToken: inviteToken.value || undefined,
    });
    await orgStore.fetchOrganizations();
    if (orgStore.needsOnboarding) {
      await router.push({ name: 'onboarding' });
    } else {
      await router.push({ name: 'dashboard' });
    }
  } catch {
    localError.value = authStore.error ?? 'No se pudo completar el registro';
  }
}

onMounted(() => {
  const token = route.query.invite;
  if (typeof token === 'string' && token.length > 0) {
    inviteToken.value = token;
    void loadInvitePreview(token);
  }
});
</script>

<template>
  <BaseCard
    :title="invitePreview ? `Unirse a ${invitePreview.organizationName}` : 'Crear cuenta'"
    :subtitle="invitePreview ? 'Te invitaron a colaborar en el equipo' : 'Empieza a gestionar tus redes con IA'"
  >
    <form class="auth-form" @submit.prevent="handleSubmit">
      <Message
        v-if="invitePreview?.expired"
        severity="error"
        :closable="false"
        class="w-full"
      >
        Esta invitación ha expirado. Pide una nueva al administrador.
      </Message>

      <div class="field">
        <label for="name">Tu nombre</label>
        <InputText id="name" v-model="name" autocomplete="name" class="w-full" required />
      </div>

      <div v-if="!inviteToken" class="field">
        <label for="org">Nombre de la empresa (opcional)</label>
        <InputText id="org" v-model="organizationName" class="w-full" />
      </div>

      <div class="field">
        <label for="email">Correo electrónico</label>
        <InputText
          id="email"
          v-model="email"
          type="email"
          autocomplete="email"
          class="w-full"
          :readonly="!!inviteToken"
          required
        />
      </div>

      <div class="field">
        <label for="password">Contraseña</label>
        <Password
          id="password"
          v-model="password"
          toggle-mask
          autocomplete="new-password"
          class="w-full"
          input-class="w-full"
          required
        />
        <small class="text-muted">{{ PASSWORD_HINT }}</small>
      </div>

      <Message v-if="localError" severity="error" :closable="false" class="w-full">
        {{ localError }}
      </Message>

      <BaseButton
        type="submit"
        icon="pi pi-user-plus"
        :loading="authStore.loading || loadingPreview"
        :disabled="invitePreview?.expired === true"
        fluid
      >
        {{ inviteToken ? 'Aceptar invitación' : 'Crear cuenta' }}
      </BaseButton>

      <p class="auth-footer">
        ¿Ya tienes cuenta?
        <router-link :to="inviteToken ? `/login?invite=${inviteToken}` : '/login'">
          Inicia sesión
        </router-link>
      </p>
    </form>
  </BaseCard>
</template>
