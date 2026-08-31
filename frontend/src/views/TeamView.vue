<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Message from 'primevue/message';
import ProgressSpinner from 'primevue/progressspinner';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import { useTeamStore } from '@/stores/team';
import { useAuthStore } from '@/stores/auth';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const teamStore = useTeamStore();
const authStore = useAuthStore();

const inviteEmail = ref('');
const inviteRole = ref<'admin' | 'editor' | 'viewer'>('editor');
const copied = ref(false);

const canManage = computed(() =>
  authStore.user?.role === 'owner' || authStore.user?.role === 'admin',
);
const canChangeRoles = computed(() => authStore.user?.role === 'owner');
const seatsLabel = computed(() => {
  if (!teamStore.seats) return '';
  const { used, pending, limit } = teamStore.seats;
  return `${used + pending} / ${limit} usuarios (incl. invitaciones pendientes)`;
});

const roleOptions = [
  { label: 'Administrador', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Visualizador', value: 'viewer' },
];

function roleLabel(role: string): string {
  const map: Record<string, string> = {
    owner: 'Propietario',
    admin: 'Administrador',
    editor: 'Editor',
    viewer: 'Visualizador',
  };
  return map[role] ?? role;
}

async function handleInvite() {
  await teamStore.invite({ email: inviteEmail.value, role: inviteRole.value });
  inviteEmail.value = '';
}

async function copyInviteLink() {
  if (!teamStore.lastInviteLink) return;
  await navigator.clipboard.writeText(teamStore.lastInviteLink);
  copied.value = true;
  setTimeout(() => { copied.value = false; }, 2000);
}

async function handleRemove(userId: string) {
  if (!confirm('¿Eliminar a este miembro del equipo?')) return;
  await teamStore.removeMember(userId);
}

async function handleCancelInvite(id: string) {
  await teamStore.cancelInvitation(id);
}

async function handleRoleChange(userId: string, role: 'admin' | 'editor' | 'viewer') {
  await teamStore.updateRole(userId, role);
}

onMounted(() => teamStore.fetchTeam());
</script>

<template>
  <div v-if="teamStore.loading && !teamStore.members.length" class="empty-state">
    <ProgressSpinner style="width: 2rem; height: 2rem" />
    <p>Cargando equipo...</p>
  </div>

  <div v-else class="page-stack max-w-4xl">
    <BaseCard title="Equipo" :subtitle="seatsLabel || 'Miembros de tu organización'">
      <Message v-if="teamStore.error" severity="error" :closable="false" class="mb-3">
        {{ teamStore.error }}
      </Message>

      <DataTable :value="teamStore.members" striped-rows class="mb-4">
        <Column field="name" header="Nombre" />
        <Column field="email" header="Correo" />
        <Column header="Rol">
          <template #body="{ data }">
            <Select
              v-if="canChangeRoles && data.role !== 'owner' && data.userId !== authStore.user?.id"
              :model-value="data.role"
              :options="roleOptions"
              option-label="label"
              option-value="value"
              class="w-full"
              @update:model-value="(v: 'admin' | 'editor' | 'viewer') => handleRoleChange(data.userId, v)"
            />
            <span v-else>{{ roleLabel(data.role) }}</span>
          </template>
        </Column>
        <Column v-if="canManage" header="">
          <template #body="{ data }">
            <BaseButton
              v-if="data.userId !== authStore.user?.id && data.role !== 'owner'"
              variant="danger"
              size="sm"
              icon="pi pi-trash"
              @click="handleRemove(data.userId)"
            />
          </template>
        </Column>
      </DataTable>
    </BaseCard>

    <BaseCard
      v-if="canManage"
      title="Invitar miembro"
      subtitle="Comparte el enlace con tu equipo (válido 7 días)"
    >
      <form class="page-stack" @submit.prevent="handleInvite">
        <div class="field">
          <label for="invite-email">Correo electrónico</label>
          <InputText id="invite-email" v-model="inviteEmail" type="email" class="w-full" required />
        </div>
        <div class="field">
          <label for="invite-role">Rol</label>
          <Select
            id="invite-role"
            v-model="inviteRole"
            :options="roleOptions"
            option-label="label"
            option-value="value"
            class="w-full"
          />
        </div>
        <BaseButton type="submit" icon="pi pi-user-plus" :loading="teamStore.loading">
          Enviar invitación
        </BaseButton>

        <Message v-if="teamStore.lastInviteLink" severity="success" :closable="false">
          <p v-if="teamStore.lastEmailSent" style="margin: 0 0 0.5rem">
            Invitación enviada por correo. También puedes compartir este enlace:
          </p>
          <p v-else style="margin: 0 0 0.5rem">
            Invitación creada. Comparte este enlace (configura RESEND_API_KEY para envío automático):
          </p>
          <code style="word-break: break-all">{{ teamStore.lastInviteLink }}</code>
          <div class="mt-2">
            <BaseButton variant="secondary" size="sm" icon="pi pi-copy" @click="copyInviteLink">
              {{ copied ? 'Copiado' : 'Copiar enlace' }}
            </BaseButton>
          </div>
        </Message>
      </form>
    </BaseCard>

    <BaseCard
      v-if="canManage && teamStore.invitations.length"
      title="Invitaciones pendientes"
    >
      <DataTable :value="teamStore.invitations" striped-rows>
        <Column field="email" header="Correo" />
        <Column header="Rol">
          <template #body="{ data }">{{ roleLabel(data.role) }}</template>
        </Column>
        <Column field="invitedByName" header="Invitado por" />
        <Column header="">
          <template #body="{ data }">
            <BaseButton
              variant="danger"
              size="sm"
              icon="pi pi-times"
              @click="handleCancelInvite(data.id)"
            />
          </template>
        </Column>
      </DataTable>
    </BaseCard>
  </div>
</template>
