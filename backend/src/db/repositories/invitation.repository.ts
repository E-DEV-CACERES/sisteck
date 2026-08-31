import { v4 as uuidv4 } from 'uuid';
import { randomBytes } from 'crypto';
import { query, queryOne, execute } from '../client';
import type { MemberRole } from '../../models/auth.model';
import type { TeamInvitation } from '../../models/team.model';

interface InvitationRow {
  id: string;
  organization_id: string;
  email: string;
  role: string;
  token: string;
  invited_by_user_id: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
  invited_by_name?: string;
}

function rowToInvitation(row: InvitationRow): TeamInvitation {
  return {
    id: row.id,
    organizationId: row.organization_id,
    email: row.email,
    role: row.role as MemberRole,
    token: row.token,
    invitedByUserId: row.invited_by_user_id,
    invitedByName: row.invited_by_name ?? '',
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at ?? undefined,
    createdAt: row.created_at,
  };
}

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

export const invitationRepository = {
  async create(
    organizationId: string,
    email: string,
    role: MemberRole,
    invitedByUserId: string,
    expiresAt: Date,
  ): Promise<TeamInvitation> {
    const now = new Date().toISOString();
    const invitation: TeamInvitation = {
      id: uuidv4(),
      organizationId,
      email: email.trim().toLowerCase(),
      role,
      token: generateToken(),
      invitedByUserId,
      invitedByName: '',
      expiresAt: expiresAt.toISOString(),
      createdAt: now,
    };

    await execute(
      `INSERT INTO organization_invitations
        (id, organization_id, email, role, token, invited_by_user_id, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        invitation.id,
        invitation.organizationId,
        invitation.email,
        invitation.role,
        invitation.token,
        invitation.invitedByUserId,
        invitation.expiresAt,
        invitation.createdAt,
      ],
    );
    return invitation;
  },

  async findByToken(token: string): Promise<TeamInvitation | null> {
    const row = await queryOne<InvitationRow>(
      `SELECT i.*, u.name AS invited_by_name
       FROM organization_invitations i
       JOIN users u ON u.id = i.invited_by_user_id
       WHERE i.token = $1`,
      [token],
    );
    return row ? rowToInvitation(row) : null;
  },

  async findPendingByOrganization(organizationId: string): Promise<TeamInvitation[]> {
    const rows = await query<InvitationRow>(
      `SELECT i.*, u.name AS invited_by_name
       FROM organization_invitations i
       JOIN users u ON u.id = i.invited_by_user_id
       WHERE i.organization_id = $1 AND i.accepted_at IS NULL
       ORDER BY i.created_at DESC`,
      [organizationId],
    );
    return rows.map(rowToInvitation);
  },

  async findPendingByEmail(email: string): Promise<TeamInvitation | null> {
    const row = await queryOne<InvitationRow>(
      `SELECT i.*, u.name AS invited_by_name
       FROM organization_invitations i
       JOIN users u ON u.id = i.invited_by_user_id
       WHERE i.email = $1 AND i.accepted_at IS NULL
       ORDER BY i.created_at DESC
       LIMIT 1`,
      [email.trim().toLowerCase()],
    );
    return row ? rowToInvitation(row) : null;
  },

  async countPendingByOrganization(organizationId: string): Promise<number> {
    const row = await queryOne<{ c: number }>(
      'SELECT COUNT(*) AS c FROM organization_invitations WHERE organization_id = $1 AND accepted_at IS NULL',
      [organizationId],
    );
    return row?.c ?? 0;
  },

  async findByIdForOrganization(id: string, organizationId: string): Promise<TeamInvitation | null> {
    const row = await queryOne<InvitationRow>(
      `SELECT i.*, u.name AS invited_by_name
       FROM organization_invitations i
       JOIN users u ON u.id = i.invited_by_user_id
       WHERE i.id = $1 AND i.organization_id = $2`,
      [id, organizationId],
    );
    return row ? rowToInvitation(row) : null;
  },

  async markAccepted(id: string): Promise<void> {
    const now = new Date().toISOString();
    await execute(
      'UPDATE organization_invitations SET accepted_at = $1 WHERE id = $2',
      [now, id],
    );
  },

  async clearForEmail(organizationId: string, email: string): Promise<void> {
    await execute(
      'DELETE FROM organization_invitations WHERE organization_id = $1 AND email = $2',
      [organizationId, email.trim().toLowerCase()],
    );
  },

  async delete(id: string, organizationId: string): Promise<boolean> {
    const changes = await execute(
      'DELETE FROM organization_invitations WHERE id = $1 AND organization_id = $2 AND accepted_at IS NULL',
      [id, organizationId],
    );
    return changes > 0;
  },
};
