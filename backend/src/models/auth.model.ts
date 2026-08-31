export type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: MemberRole;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  organizationName: string;
  role: MemberRole;
}

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
  organizationName?: string;
  inviteToken?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}
