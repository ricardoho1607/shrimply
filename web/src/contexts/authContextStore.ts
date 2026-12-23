"use client";

import { createContext, useContext } from 'react';
import type { FarmPermissionOverrides } from '../../../shared/permissions';

export type UserRole = 'owner' | 'co-owner' | 'technician' | 'manager' | 'admin' | 'buyer' | 'mechanic' | 'consultant';
export type StaffRole = 'co-owner' | 'manager' | 'technician' | 'admin' | 'mechanic';

export interface AuthUser {
  id: string;
  uid: string;
  email: string;
  name?: string;
  phone?: string;
  profileImage?: string;
  role?: UserRole;
  hasCompletedSetup: boolean;
  companyId?: string;
  invitedBy?: string;
  inviteToken?: string;
  joinedDate?: string;
  lastActive?: string;
  permissionOverrides?: FarmPermissionOverrides;
  founderAccessSuspended?: boolean;
}

export interface CompanyDeletionRequest {
  requestedBy: string;
  requestedByName?: string;
  requestedAt: unknown;
  status: 'pending' | 'approved' | 'cancelled';
  requiredApproverIds: string[];
  approvedByIds: string[];
  cancelledBy?: string;
  cancelledAt?: unknown;
}

export interface PendingInvite {
  email: string;
  role: UserRole;
  invitedBy: string;
  inviteToken: string;
  inviteDate: string;
  message?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  companyId?: string;
}

export interface AuthCompany {
  id: string;
  companyName: string;
  primaryLocation?: {
    address?: string;
    latitude?: number;
    longitude?: number;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    placeId?: string;
  } | string;
  locationData?: {
    latitude?: number;
    longitude?: number;
  };
  farmType: string;
  businessSize: 'small' | 'medium' | 'large' | 'enterprise';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
  isSearchable?: boolean;
  ownerId: string;
  teamMembers: string[];
  pendingInvites: PendingInvite[];
  timeZone?: string;
  harvestProjectionMarketPrices?: Record<string, number>;
  deletionRequest?: CompanyDeletionRequest;
  currency?: string;
  currencyCode?: string;
}

export interface JoinRequest {
  id: string;
  companyId: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedRole: StaffRole;
  message?: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  processedBy?: string;
  processedAt?: string;
}

export interface CompanySearchResult {
  id: string;
  companyName: string;
  primaryLocation?: { address?: string } | string;
  farmType?: string;
  businessSize?: string;
  memberCount: number;
}

export interface CompanySetupData {
  companyName: string;
  primaryLocation: AuthCompany['primaryLocation'];
  farmType: string;
  businessSize?: 'small' | 'medium' | 'large' | 'enterprise';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
  isSearchable?: boolean;
  timeZone?: string;
  [key: string]: unknown;
}

export interface AuthContextType {
  user: AuthUser | null;
  company: AuthCompany | null;
  loading: boolean;
  companyLoading: boolean;
  signIn: (email: string, password: string, inviteToken?: string) => Promise<void>;
  signInWithGoogle: (inviteToken?: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, inviteToken?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  emailVerified: boolean;
  resendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
  signOut: () => Promise<void>;
  completeRoleSelection: (role: UserRole) => Promise<void>;
  resetRoleSelection: () => Promise<void>;
  completeCompanySetup: (companyData: CompanySetupData) => Promise<void>;
  requestToJoinCompany: (request: { companyId: string; requestedRole: StaffRole; message?: string }) => Promise<void>;
  searchCompanies: (searchTerm: string) => Promise<CompanySearchResult[]>;
  getJoinRequests: () => Promise<JoinRequest[]>;
  approveJoinRequest: (requestId: string) => Promise<void>;
  rejectJoinRequest: (requestId: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  requestCompanyDeletion: () => Promise<{ status: string; approvedCount?: number; totalRequired?: number }>;
  approveCompanyDeletion: () => Promise<{ status: string; approvedCount?: number; totalRequired?: number }>;
  cancelCompanyDeletion: () => Promise<{ success: boolean; status: string }>;
  refreshCompanyData: () => Promise<void>;
  isAuthenticated: boolean;
  needsRoleSelection: boolean;
  needsSetup: boolean;
  isBuyer: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
