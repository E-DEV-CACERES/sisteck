import { organizationRepository } from '../db/repositories/organization.repository';
import { invitationRepository } from '../db/repositories/invitation.repository';
import { userRepository } from '../db/repositories/user.repository';
import { getPlanLimits } from '../lib/plans';
import { roleLabelEs, teamInviteEmailHtml } from '../lib/email-templates';
import { emailService } from './email.service';
import type { MemberRole } from '../models/auth.model';
import type {
  CreateInvitationDto,
  CreateInvitationResult,
  InvitePreview,
  TeamInvitation,
  TeamMember,
} from '../models/team.model';

const INVITE_EXPIRY_DAYS = 7;

function buildInviteLink(token: string): string {
  const base = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
  return `${base}/register?invite=${token}`;
}

function isExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() < Date.now();
}

export class TeamService {
  async listMembers(organizationId: string): Promise<TeamMember[]> {
    return organizationRepository.listMembersWithUsers(organizationId);
  }

  async listInvitations(organizationId: string): Promise<TeamInvitation[]> {
    const invites = await invitationRepository.findPendingByOrganization(organizationId);
    return invites.filter((inv) => !isExpired(inv.expiresAt));
  }

  async getSeatUsage(organizationId: string): Promise<{ used: number; limit: number; pending: number }> {
    const org = await organizationRepository.findBillingById(organizationId);
    const limits = getPlanLimits(org?.plan ?? 'free');
    const members = await organizationRepository.countMembers(organizationId);
    const pending = await invitationRepository.countPendingByOrganization(organizationId);
    return {
      used: members,
      pending,
      limit: limits.maxMembers,
    };
  }

  async createInvitation(
    organizationId: string,
    invitedByUserId: string,
    dto: CreateInvitationDto,
  ): Promise<CreateInvitationResult> {
    const email = dto.email.trim().toLowerCase();
    const role = dto.role;

    if (role === 'owner') {
      throw new Error('No se puede invitar como propietario');
    }

    const org = await organizationRepository.findById(organizationId);
    if (!org) {
      throw new Error('Organización no encontrada');
    }

    const seats = await this.getSeatUsage(organizationId);
    if (seats.used + seats.pending >= seats.limit) {
      throw new Error(`Límite de usuarios alcanzado (${seats.limit}). Mejora tu plan para invitar más.`);
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      const membership = await organizationRepository.findMembership(existingUser.id, organizationId);
      if (membership) {
        throw new Error('Este usuario ya es miembro del equipo');
      }
    }

    const pending = await invitationRepository.findPendingByEmail(email);
    if (pending && pending.organizationId === organizationId) {
      throw new Error('Ya existe una invitación pendiente para este correo');
    }

    await invitationRepository.clearForEmail(organizationId, email);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS);

    const invitation = await invitationRepository.create(
      organizationId,
      email,
      role,
      invitedByUserId,
      expiresAt,
    );

    const inviteLink = buildInviteLink(invitation.token);
    const inviter = await userRepository.findById(invitedByUserId);
    let emailSent = false;

    if (emailService.isConfigured()) {
      emailSent = await emailService.send(
        email,
        `Invitación a ${org.name} — Sistek`,
        teamInviteEmailHtml({
          organizationName: org.name,
          inviterName: inviter?.name ?? 'Un administrador',
          role: roleLabelEs(role),
          inviteLink,
          expiresAt: invitation.expiresAt,
        }),
      );
    }

    return {
      invitation,
      inviteLink,
      emailSent,
    };
  }

  async cancelInvitation(organizationId: string, invitationId: string): Promise<boolean> {
    return invitationRepository.delete(invitationId, organizationId);
  }

  async previewInvitation(token: string): Promise<InvitePreview | null> {
    const invitation = await invitationRepository.findByToken(token);
    if (!invitation || invitation.acceptedAt) {
      return null;
    }

    const org = await organizationRepository.findById(invitation.organizationId);
    if (!org) {
      return null;
    }

    return {
      organizationName: org.name,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      expired: isExpired(invitation.expiresAt),
    };
  }

  async acceptInvitation(
    userId: string,
    token: string,
  ): Promise<{ organizationId: string; organizationName: string; role: MemberRole }> {
    const invitation = await invitationRepository.findByToken(token);
    if (!invitation || invitation.acceptedAt) {
      throw new Error('Invitación no válida');
    }
    if (isExpired(invitation.expiresAt)) {
      throw new Error('La invitación ha expirado');
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }
    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new Error('Esta invitación es para otro correo electrónico');
    }

    const existing = await organizationRepository.findMembership(userId, invitation.organizationId);
    if (existing) {
      await invitationRepository.markAccepted(invitation.id);
      const org = (await organizationRepository.findById(invitation.organizationId))!;
      return { organizationId: org.id, organizationName: org.name, role: existing.role };
    }

    const seats = await this.getSeatUsage(invitation.organizationId);
    if (seats.used >= seats.limit) {
      throw new Error('El equipo alcanzó el límite de usuarios');
    }

    await organizationRepository.addMember(invitation.organizationId, userId, invitation.role);
    await invitationRepository.markAccepted(invitation.id);

    const org = (await organizationRepository.findById(invitation.organizationId))!;
    return { organizationId: org.id, organizationName: org.name, role: invitation.role };
  }

  async removeMember(
    organizationId: string,
    actorUserId: string,
    targetUserId: string,
  ): Promise<void> {
    if (actorUserId === targetUserId) {
      throw new Error('No puedes eliminarte a ti mismo');
    }

    const target = await organizationRepository.findMembership(targetUserId, organizationId);
    if (!target) {
      throw new Error('Miembro no encontrado');
    }

    if (target.role === 'owner' && (await organizationRepository.countOwners(organizationId)) <= 1) {
      throw new Error('Debe quedar al menos un propietario en el equipo');
    }

    await organizationRepository.removeMember(organizationId, targetUserId);
  }

  async updateMemberRole(
    organizationId: string,
    targetUserId: string,
    newRole: MemberRole,
  ): Promise<void> {
    const member = await organizationRepository.findMembership(targetUserId, organizationId);
    if (!member) {
      throw new Error('Miembro no encontrado');
    }

    if (
      member.role === 'owner'
      && newRole !== 'owner'
      && (await organizationRepository.countOwners(organizationId)) <= 1
    ) {
      throw new Error('Debe quedar al menos un propietario en el equipo');
    }

    if (newRole === 'owner' && member.role !== 'owner') {
      throw new Error('La transferencia de propiedad no está disponible en esta versión');
    }

    await organizationRepository.updateMemberRole(organizationId, targetUserId, newRole);
  }
}

export const teamService = new TeamService();
