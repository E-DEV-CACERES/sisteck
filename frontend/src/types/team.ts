import type { MemberRole } from './auth';

export interface TeamMember {
  id: string;
  userId: string;
  email: string;
  name: string;
  role: MemberRole;
  joinedAt: string;
}

export interface TeamInvitation {
  id: string;
  organizationId: string;
  email: string;
  role: MemberRole;
  token: string;
  invitedByUserId: string;
  invitedByName: string;
  expiresAt: string;
  createdAt: string;
}

export interface TeamSeats {
  used: number;
  pending: number;
  limit: number;
}

export interface InvitePreview {
  organizationName: string;
  email: string;
  role: MemberRole;
  expiresAt: string;
  expired: boolean;
}

export interface CreateInvitationPayload {
  email: string;
  role: 'admin' | 'editor' | 'viewer';
}

export interface CreateInvitationResponse {
  invitation: TeamInvitation;
  inviteLink: string;
  emailSent: boolean;
}
