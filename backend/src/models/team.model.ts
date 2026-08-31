import type { MemberRole } from './auth.model';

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
  acceptedAt?: string;
  createdAt: string;
}

export interface InvitePreview {
  organizationName: string;
  email: string;
  role: MemberRole;
  expiresAt: string;
  expired: boolean;
}

export interface CreateInvitationDto {
  email: string;
  role: MemberRole;
}

export interface CreateInvitationResult {
  invitation: TeamInvitation;
  inviteLink: string;
  emailSent: boolean;
}
