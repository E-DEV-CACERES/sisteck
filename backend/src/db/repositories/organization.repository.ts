import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute, boolParam } from '../client';
import type { Organization, OrganizationMember, MemberRole } from '../../models/auth.model';
import type { OrganizationBilling } from '../../models/billing.model';
import type { PlanId, SubscriptionStatus } from '../../lib/plans';
import { uniqueSlugAsync } from '../../lib/slug';

interface OrgRow {
  id: string;
  name: string;
  slug: string;
  plan?: string;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  subscription_status?: string | null;
  trial_ends_at?: string | null;
  trial_reminder_sent_at?: string | null;
  onboarding_completed?: boolean | number | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: MemberRole;
  onboardingCompleted: boolean;
}

interface MemberRow {
  id: string;
  organization_id: string;
  user_id: string;
  role: string;
  created_at: string;
}

function isOnboardingCompleted(value: boolean | number | null | undefined): boolean {
  return value === true || value === 1;
}

function rowToBilling(row: OrgRow): OrganizationBilling {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    plan: (row.plan ?? 'free') as PlanId,
    stripeCustomerId: row.stripe_customer_id ?? undefined,
    stripeSubscriptionId: row.stripe_subscription_id ?? undefined,
    subscriptionStatus: (row.subscription_status ?? 'active') as SubscriptionStatus,
    trialEndsAt: row.trial_ends_at ?? undefined,
    onboardingCompleted: isOnboardingCompleted(row.onboarding_completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToOrg(row: OrgRow): Organization {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToMember(row: MemberRow): OrganizationMember {
  return {
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    role: row.role as MemberRole,
    createdAt: row.created_at,
  };
}

export const organizationRepository = {
  async slugExists(slug: string): Promise<boolean> {
    const row = await queryOne<{ one: number }>(
      'SELECT 1 AS one FROM organizations WHERE slug = $1',
      [slug],
    );
    return row !== null;
  },

  async create(name: string): Promise<Organization> {
    const now = new Date().toISOString();
    const slug = await uniqueSlugAsync(name, (s) => this.slugExists(s));
    const org: Organization = {
      id: uuidv4(),
      name: name.trim(),
      slug,
      createdAt: now,
      updatedAt: now,
    };

    await execute(
      `INSERT INTO organizations (id, name, slug, plan, subscription_status, created_at, updated_at)
       VALUES ($1, $2, $3, 'free', 'active', $4, $5)`,
      [org.id, org.name, org.slug, org.createdAt, org.updatedAt],
    );
    return org;
  },

  async findBillingById(id: string): Promise<OrganizationBilling | null> {
    const row = await queryOne<OrgRow>('SELECT * FROM organizations WHERE id = $1', [id]);
    return row ? rowToBilling(row) : null;
  },

  async findByStripeCustomerId(customerId: string): Promise<OrganizationBilling | null> {
    const row = await queryOne<OrgRow>(
      'SELECT * FROM organizations WHERE stripe_customer_id = $1',
      [customerId],
    );
    return row ? rowToBilling(row) : null;
  },

  async updateStripeCustomer(organizationId: string, customerId: string): Promise<void> {
    const now = new Date().toISOString();
    await execute(
      'UPDATE organizations SET stripe_customer_id = $1, updated_at = $2 WHERE id = $3',
      [customerId, now, organizationId],
    );
  },

  async updateSubscription(
    organizationId: string,
    data: {
      plan?: PlanId;
      stripeSubscriptionId?: string;
      subscriptionStatus?: SubscriptionStatus;
    },
  ): Promise<void> {
    const now = new Date().toISOString();
    const current = await this.findBillingById(organizationId);
    if (!current) return;

    await execute(
      `UPDATE organizations SET
        plan = $1,
        stripe_subscription_id = $2,
        subscription_status = $3,
        updated_at = $4
       WHERE id = $5`,
      [
        data.plan ?? current.plan,
        data.stripeSubscriptionId ?? current.stripeSubscriptionId ?? null,
        data.subscriptionStatus ?? current.subscriptionStatus,
        now,
        organizationId,
      ],
    );
  },

  async findById(id: string): Promise<Organization | null> {
    const row = await queryOne<OrgRow>('SELECT * FROM organizations WHERE id = $1', [id]);
    return row ? rowToOrg(row) : null;
  },

  async findAll(): Promise<Organization[]> {
    const rows = await query<OrgRow>('SELECT * FROM organizations ORDER BY created_at ASC');
    return rows.map(rowToOrg);
  },

  async findMembership(userId: string, organizationId: string): Promise<OrganizationMember | null> {
    const row = await queryOne<MemberRow>(
      'SELECT * FROM organization_members WHERE user_id = $1 AND organization_id = $2',
      [userId, organizationId],
    );
    return row ? rowToMember(row) : null;
  },

  async addMember(
    organizationId: string,
    userId: string,
    role: MemberRole,
  ): Promise<OrganizationMember> {
    const now = new Date().toISOString();
    const member: OrganizationMember = {
      id: uuidv4(),
      organizationId,
      userId,
      role,
      createdAt: now,
    };

    await execute(
      `INSERT INTO organization_members (id, organization_id, user_id, role, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [member.id, member.organizationId, member.userId, member.role, member.createdAt],
    );
    return member;
  },

  async findAllForUser(userId: string): Promise<OrganizationSummary[]> {
    const rows = await query<{
      id: string;
      name: string;
      slug: string;
      onboarding_completed: boolean | number | null;
      role: string;
    }>(
      `SELECT o.id, o.name, o.slug, o.onboarding_completed, m.role
       FROM organization_members m
       JOIN organizations o ON o.id = m.organization_id
       WHERE m.user_id = $1
       ORDER BY m.created_at ASC`,
      [userId],
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      role: row.role as MemberRole,
      onboardingCompleted: isOnboardingCompleted(row.onboarding_completed),
    }));
  },

  async completeOnboarding(organizationId: string): Promise<void> {
    const now = new Date().toISOString();
    await execute(
      'UPDATE organizations SET onboarding_completed = $1, updated_at = $2 WHERE id = $3',
      [boolParam(true), now, organizationId],
    );
  },

  async findPrimaryMembership(
    userId: string,
  ): Promise<(OrganizationMember & { organization: Organization }) | null> {
    const row = await queryOne<Record<string, string>>(
      `SELECT m.id, m.organization_id, m.user_id, m.role, m.created_at,
              o.id AS o_id, o.name AS o_name, o.slug AS o_slug, o.created_at AS o_created_at, o.updated_at AS o_updated_at
       FROM organization_members m
       JOIN organizations o ON o.id = m.organization_id
       WHERE m.user_id = $1
       ORDER BY m.created_at ASC
       LIMIT 1`,
      [userId],
    );

    if (!row) return null;

    return {
      id: row.id,
      organizationId: row.organization_id,
      userId: row.user_id,
      role: row.role as MemberRole,
      createdAt: row.created_at,
      organization: {
        id: row.o_id,
        name: row.o_name,
        slug: row.o_slug,
        createdAt: row.o_created_at,
        updatedAt: row.o_updated_at,
      },
    };
  },

  async countMembers(organizationId: string): Promise<number> {
    const row = await queryOne<{ c: number }>(
      'SELECT COUNT(*) AS c FROM organization_members WHERE organization_id = $1',
      [organizationId],
    );
    return row?.c ?? 0;
  },

  async countOwners(organizationId: string): Promise<number> {
    const row = await queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM organization_members WHERE organization_id = $1 AND role = 'owner'",
      [organizationId],
    );
    return row?.c ?? 0;
  },

  async listMembersWithUsers(organizationId: string): Promise<Array<{
    id: string;
    userId: string;
    email: string;
    name: string;
    role: MemberRole;
    joinedAt: string;
  }>> {
    const rows = await query<Record<string, string>>(
      `SELECT m.id, m.user_id, m.role, m.created_at, u.email, u.name
       FROM organization_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.organization_id = $1
       ORDER BY m.created_at ASC`,
      [organizationId],
    );

    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      email: row.email,
      name: row.name,
      role: row.role as MemberRole,
      joinedAt: row.created_at,
    }));
  },

  async updateMemberRole(
    organizationId: string,
    userId: string,
    role: MemberRole,
  ): Promise<boolean> {
    const changed = await execute(
      'UPDATE organization_members SET role = $1 WHERE organization_id = $2 AND user_id = $3',
      [role, organizationId, userId],
    );
    return changed > 0;
  },

  async removeMember(organizationId: string, userId: string): Promise<boolean> {
    const changed = await execute(
      'DELETE FROM organization_members WHERE organization_id = $1 AND user_id = $2',
      [organizationId, userId],
    );
    return changed > 0;
  },

  async findTrialRemindersDue(withinDays = 3): Promise<Array<{
    organizationId: string;
    organizationName: string;
    trialEndsAt: string;
    ownerEmail: string;
    ownerName: string;
  }>> {
    const now = Date.now();
    const deadline = now + withinDays * 24 * 60 * 60 * 1000;

    const rows = await query<Record<string, string>>(
      `SELECT o.id, o.name, o.trial_ends_at, u.email, u.name AS owner_name
       FROM organizations o
       JOIN organization_members m ON m.organization_id = o.id AND m.role = 'owner'
       JOIN users u ON u.id = m.user_id
       WHERE o.trial_ends_at IS NOT NULL
         AND o.trial_reminder_sent_at IS NULL
         AND o.subscription_status IN ('trialing', 'active')`,
    );

    const results: Array<{
      organizationId: string;
      organizationName: string;
      trialEndsAt: string;
      ownerEmail: string;
      ownerName: string;
    }> = [];

    for (const row of rows) {
      const endsAt = new Date(row.trial_ends_at).getTime();
      if (endsAt > now && endsAt <= deadline) {
        results.push({
          organizationId: row.id,
          organizationName: row.name,
          trialEndsAt: row.trial_ends_at,
          ownerEmail: row.email,
          ownerName: row.owner_name,
        });
      }
    }

    return results;
  },

  async markTrialReminderSent(organizationId: string): Promise<void> {
    const now = new Date().toISOString();
    await execute(
      'UPDATE organizations SET trial_reminder_sent_at = $1, updated_at = $2 WHERE id = $3',
      [now, now, organizationId],
    );
  },
};
