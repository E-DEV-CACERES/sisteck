import { defineStore } from 'pinia';
import { ref } from 'vue';
import { teamApi } from '@/services/api';
import type { CreateInvitationPayload, TeamInvitation, TeamMember, TeamSeats } from '@/types/team';

export const useTeamStore = defineStore('team', () => {
  const members = ref<TeamMember[]>([]);
  const invitations = ref<TeamInvitation[]>([]);
  const seats = ref<TeamSeats | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const lastInviteLink = ref<string | null>(null);
  const lastEmailSent = ref(false);

  async function fetchTeam() {
    loading.value = true;
    error.value = null;
    try {
      const [membersRes, invitesRes] = await Promise.all([
        teamApi.getMembers(),
        teamApi.getInvitations().catch(() => ({ invitations: [] as TeamInvitation[] })),
      ]);
      members.value = membersRes.members;
      seats.value = membersRes.seats;
      invitations.value = invitesRes.invitations;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'Error al cargar el equipo';
    } finally {
      loading.value = false;
    }
  }

  async function invite(payload: CreateInvitationPayload) {
    loading.value = true;
    error.value = null;
    lastInviteLink.value = null;
    lastEmailSent.value = false;
    try {
      const result = await teamApi.createInvitation(payload);
      lastInviteLink.value = result.inviteLink;
      lastEmailSent.value = result.emailSent;
      await fetchTeam();
      return result;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'Error al invitar';
      throw new Error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function cancelInvitation(id: string) {
    await teamApi.cancelInvitation(id);
    await fetchTeam();
  }

  async function removeMember(userId: string) {
    await teamApi.removeMember(userId);
    await fetchTeam();
  }

  async function updateRole(userId: string, role: CreateInvitationPayload['role']) {
    await teamApi.updateMemberRole(userId, role);
    await fetchTeam();
  }

  return {
    members,
    invitations,
    seats,
    loading,
    error,
    lastInviteLink,
    lastEmailSent,
    fetchTeam,
    invite,
    cancelInvitation,
    removeMember,
    updateRole,
  };
});
