// context/AuthContext.tsx - Fixed version with stable references and proper hook ordering
import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  reload,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, collection, query, where, limit, getDocs, updateDoc,
  serverTimestamp, onSnapshot, writeBatch
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Platform } from 'react-native';
import firebaseApp, { auth, db } from '../config/firebase';
import { useLanguage } from './LanguageContext';
import { requestVerificationEmail } from '../shared/verificationEmailClient';
import { googlePlacesService, LocationData } from '../app/services/googlePlacesService'
import { useBuyerStore } from '../app/store/buyerStore';
import { usePondStore } from '../app/store/pondStore';
import { useFeedAdditiveStore } from '../app/store/feedAdditiveStore';
import { useAssetStore } from '../app/store/assetStore';
import { useEnterpriseBlocksStore } from '../app/store/enterpriseBlocksStore';
import { useMarketplaceStore } from '../app/store/marketplaceStore';
import { syncPublicCompanyProfile } from '../app/utils/publicCompanyProfile';
import * as WebBrowser from 'expo-web-browser';
import { getSystemTimeZone, isValidTimeZone, resolveFarmTimeZone } from '../shared/farmDate';
import { isCompanyProfileComplete, isUserOnboardingComplete } from '../shared/onboarding';
import { canPreviewFarmStartup, type FarmStartupPreview } from '../shared/farmStartupPreview';
import type { FarmPermissionOverrides } from '../shared/permissions';
import {
  clearUserFarmCaches,
  enableFarmCacheForUser,
  hydrateFarmCache,
  loadActiveAuthBootstrap,
  loadCompanyAuthBootstrap,
  loadFarmStartupPreview,
  persistAuthBootstrap,
  removeAuthBootstrap,
  removeFarmCache,
} from '../app/services/farmCache';

type UserRole = 'owner' | 'co-owner' | 'technician' | 'manager' | 'admin' | 'buyer' | 'mechanic' | 'consultant';
type StaffRole = 'co-owner' | 'manager' | 'technician' | 'admin' | 'mechanic';

interface User {
  id: string;
  uid: string;
  email: string;
  name?: string;
  nickname?: string;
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

type ProfileUpdate = Partial<Pick<User, 'name' | 'nickname' | 'phone' | 'profileImage'>>;

interface Company {
  id: string;
  companyName: string;
  primaryLocation: string | LocationData;
  farmType: string;
  businessSize: 'small' | 'medium' | 'large' | 'enterprise';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
  country?: string;
  ownerId: string;
  teamMembers: string[];
  pendingInvites: PendingInvite[];
  serviceRadius?: number;
  locationData?: LocationData;
  isSearchable?: boolean;
  logo?: string;
  logoUrl?: string;
  timeZone?: string;
  currency?: string;
  currencyCode?: string;
  harvestProjectionMarketPrices?: Record<string, number>;
  deletionRequest?: CompanyDeletionRequest;
}

export interface CompanyDeletionRequest {
  requestedBy: string;
  requestedByName?: string;
  requestedAt: any;
  status: 'pending' | 'approved' | 'cancelled';
  requiredApproverIds: string[];
  approvedByIds: string[];
  cancelledBy?: string;
  cancelledAt?: any;
}

const getEffectiveUserRole = (user: User | null, company: Company | null): User['role'] | undefined => {
  if (!user) return undefined;
  const ownsFarmCompany = company?.ownerId === user.uid && company?.farmType !== 'buyer';
  return ownsFarmCompany ? 'owner' : user.role;
};

const OWNER_ROLES: UserRole[] = ['owner', 'co-owner'];
const STAFF_SETUP_ROLES: UserRole[] = ['co-owner', 'technician', 'manager', 'admin', 'mechanic'];
const AUTH_CLAIMS_VERSION = 1;
const TOKEN_REFRESH_BACKOFF_MS = [1200, 4000, 8000, 15000] as const;
const TOKEN_REFRESH_MAX_ATTEMPTS = TOKEN_REFRESH_BACKOFF_MS.length;

const normalizeClaimString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const normalizeClaimOverrides = (raw: unknown): Record<string, boolean> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([, value]) => typeof value === 'boolean')
    .sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries) as Record<string, boolean>;
};

const claimsNeedRefreshForUser = (
  claims: Record<string, unknown>,
  userData: Pick<User, 'companyId' | 'role' | 'permissionOverrides' | 'founderAccessSuspended'>,
  isCompanyOwner?: boolean,
): boolean => {
  if (claims.cv !== AUTH_CLAIMS_VERSION) return true;
  if (normalizeClaimString(claims.cid) !== normalizeClaimString(userData.companyId)) return true;
  if (normalizeClaimString(claims.rl) !== normalizeClaimString(userData.role)) return true;
  if (typeof isCompanyOwner === 'boolean' && (claims.co === true) !== isCompanyOwner) return true;
  if ((claims.susp === true) !== (userData.founderAccessSuspended === true)) return true;
  const tokenOverrides = normalizeClaimOverrides(claims.po);
  const docOverrides = normalizeClaimOverrides(userData.permissionOverrides);
  return JSON.stringify(tokenOverrides) !== JSON.stringify(docOverrides);
};

const getUserClaimsSignature = (
  uid: string,
  userData: Pick<User, 'companyId' | 'role' | 'permissionOverrides' | 'founderAccessSuspended'>,
  isCompanyOwner?: boolean,
): string => JSON.stringify([
  uid,
  normalizeClaimString(userData.companyId),
  normalizeClaimString(userData.role),
  typeof isCompanyOwner === 'boolean' ? isCompanyOwner : null,
  userData.founderAccessSuspended === true,
  normalizeClaimOverrides(userData.permissionOverrides),
]);

const ensureVerifiedEmail = async (message: string, locale: string) => {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('You must be signed in.');

  await reload(currentUser);
  if (!currentUser.emailVerified) {
    await requestVerificationEmail(firebaseFunctions, locale);
    throw new Error(message);
  }

  await currentUser.getIdToken(true);
};
const isOwnerRole = (role?: UserRole | null) => !!role && OWNER_ROLES.includes(role);
const isProtectedOwnerRole = (role?: UserRole | null) => role === 'owner' || role === 'co-owner';

interface PendingInvite {
  email: string;
  role: UserRole;
  invitedBy: string;
  inviteToken: string;
  inviteDate: string;
  message?: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  companyId?: string;
}

interface CompanyInviteResult {
  inviteId: string;
  inviteToken: string;
  inviteLink: string;
  expiresAt: string;
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: 'active' | 'pending' | 'inactive';
  joinedDate: string;
  lastActive?: string;
}

interface JoinRequest {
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

interface CompanySearchResult {
  id: string;
  companyName: string;
  region: string;
  country: string;
  farmType: string;
  businessSize: string;
  memberCount: number;
  logo?: string;
  logoUrl?: string;
}

interface CompanySetupData {
  companyName: string;
  primaryLocation: string | LocationData;
  country?: string;
  farmType: string;
  businessSize?: 'small' | 'medium' | 'large' | 'enterprise';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
  serviceRadius?: number;
  locationData?: LocationData;
  timeZone?: string;
}

interface AuthContextType {
  user: User | null;
  company: Company | null;
  loading: boolean;
  signIn: (email: string, password: string, inviteToken?: string, keepMeSignedIn?: boolean) => Promise<void>;
  signUp: (email: string, password: string, inviteToken?: string, keepMeSignedIn?: boolean) => Promise<void>;
  emailVerified: boolean;
  resendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
  signInWithGoogle: (inviteToken?: string, idToken?: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeRoleSelection: (role: UserRole) => Promise<void>;
  completeCompanySetup: (companyData: CompanySetupData) => Promise<void>;
  updateUserProfile?: (profileData: ProfileUpdate) => Promise<void>;
  inviteTeamMember?: (inviteData: { email: string; role: StaffRole; message?: string }) => Promise<CompanyInviteResult>;
  requestToJoinCompany: (request: { companyId: string; requestedRole: StaffRole; message?: string }) => Promise<void>;
  searchCompanies: (query: string) => Promise<CompanySearchResult[]>;
  getJoinRequests: () => Promise<JoinRequest[]>;
  approveJoinRequest: (requestId: string) => Promise<void>;
  rejectJoinRequest: (requestId: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  requestCompanyDeletion: () => Promise<{ status: string; approvedCount?: number; totalRequired?: number }>;
  approveCompanyDeletion: () => Promise<{ status: string; approvedCount?: number; totalRequired?: number }>;
  cancelCompanyDeletion: () => Promise<{ success: boolean; status: string }>;
  getTeamMembers: () => Promise<TeamMember[]>;
  acceptInvite: (inviteToken: string) => Promise<void>;
  refreshUserData: () => Promise<void>;
  refreshCompanyData: (overrideCompanyId?: string) => Promise<void>;
  isAuthenticated: boolean;
  needsRoleSelection: boolean;
  needsSetup: boolean;
  isBuyer: boolean;
  isUsingCachedFarmData: boolean;
  farmStartupPreview: FarmStartupPreview | null;
  isCompanyAuthoritativelyResolved: boolean;
  getCompanyLocationData: () => LocationData | null;
  getCompanyLocationString: () => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

const firebaseFunctions = getFunctions(firebaseApp);

const convertStringToLocationData = (locationString: string): LocationData => ({
  address: locationString,
  city: locationString.split(',')[0]?.trim() || locationString,
  state: locationString.split(',')[1]?.trim() || 'Unknown State',
  country: 'Indonesia',
  latitude: 0,
  longitude: 0,
  placeId: `legacy-${Date.now()}`,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentLanguage } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(() => auth.currentUser?.emailVerified ?? false);
  const [company, setCompany] = useState<Company | null>(null);
  const [companyResolved, setCompanyResolved] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [cachedFarmAvailable, setCachedFarmAvailable] = useState(false);
  const [farmStartupPreview, setFarmStartupPreview] = useState<FarmStartupPreview | null>(null);
  const previousCompanyRef = useRef<Company | null>(null);
  const lastPersistedBootstrapUserRef = useRef<string | null>(null);
  const authGenerationRef = useRef(0);
  const timeZoneMigrationRef = useRef<Set<string>>(new Set());
  const publicMemberCountSyncRef = useRef<Map<string, number>>(new Map());
  const tokenRefreshStateRef = useRef<{
    signature: string | null;
    attempts: number;
    lastAttemptAt: number;
    timer: ReturnType<typeof setTimeout> | null;
  }>({ signature: null, attempts: 0, lastAttemptAt: 0, timer: null });
  const clearPondData = usePondStore((state) => state.clearData);
  const clearBuyerData = useBuyerStore((state) => state.clearData);
  const clearAllAccountStores = useCallback(() => {
    clearPondData();
    clearBuyerData();
    useFeedAdditiveStore.getState().clearData();
    useAssetStore.getState().clearData();
    useEnterpriseBlocksStore.getState().clearData();
    useMarketplaceStore.getState().clearData();
  }, [clearBuyerData, clearPondData]);

  const clearPendingTokenRefresh = useCallback(() => {
    const state = tokenRefreshStateRef.current;
    if (state.timer !== null) {
      clearTimeout(state.timer);
      state.timer = null;
    }
    state.signature = null;
    state.attempts = 0;
  }, []);

  const maybeScheduleClaimsTokenRefresh = useCallback((
    uid: string,
    userData: User,
    isCurrent: () => boolean,
    isCompanyOwner?: boolean,
  ) => {
    const currentUser = auth.currentUser;
    if (
      !currentUser
      || currentUser.uid !== uid
      || typeof currentUser.getIdTokenResult !== 'function'
      || typeof currentUser.getIdToken !== 'function'
    ) {
      return;
    }

    const resolvedIsOwner = typeof isCompanyOwner === 'boolean'
      ? isCompanyOwner
      : (userData.companyId && previousCompanyRef.current?.id === userData.companyId
        ? previousCompanyRef.current.ownerId === uid
        : undefined);
    const signature = getUserClaimsSignature(uid, userData, resolvedIsOwner);
    const state = tokenRefreshStateRef.current;
    if (state.signature !== signature) {
      if (state.timer !== null) {
        clearTimeout(state.timer);
        state.timer = null;
      }
      state.signature = signature;
      state.attempts = 0;
    }

    void currentUser.getIdTokenResult().then((tokenResult: { claims?: Record<string, unknown> } | null | undefined) => {
      if (!isCurrent() || state.signature !== signature) return;
      const claims = (tokenResult?.claims ?? {}) as Record<string, unknown>;
      if (!claimsNeedRefreshForUser(claims, userData, resolvedIsOwner)) {
        if (state.timer !== null) {
          clearTimeout(state.timer);
          state.timer = null;
        }
        return;
      }
      if (state.attempts >= TOKEN_REFRESH_MAX_ATTEMPTS || state.timer !== null) return;

      const targetDelay = TOKEN_REFRESH_BACKOFF_MS[Math.min(state.attempts, TOKEN_REFRESH_BACKOFF_MS.length - 1)];
      const elapsed = state.lastAttemptAt > 0
        ? Date.now() - state.lastAttemptAt
        : targetDelay;
      const delay = Math.max(targetDelay, targetDelay - elapsed);

      state.timer = setTimeout(() => {
        state.timer = null;
        if (!isCurrent() || state.signature !== signature) return;
        const activeUser = auth.currentUser;
        if (!activeUser || activeUser.uid !== uid || typeof activeUser.getIdToken !== 'function') return;
        state.attempts += 1;
        state.lastAttemptAt = Date.now();
        void activeUser.getIdToken(true)
          .then(() => (
            typeof activeUser.getIdTokenResult === 'function'
              ? activeUser.getIdTokenResult()
              : null
          ))
          .then((refreshedResult: { claims?: Record<string, unknown> } | null | undefined) => {
            if (!isCurrent() || state.signature !== signature || !refreshedResult) return;
            const refreshedClaims = (refreshedResult.claims ?? {}) as Record<string, unknown>;
            if (
              claimsNeedRefreshForUser(refreshedClaims, userData, resolvedIsOwner)
              && state.attempts < TOKEN_REFRESH_MAX_ATTEMPTS
            ) {
              maybeScheduleClaimsTokenRefresh(uid, userData, isCurrent, resolvedIsOwner);
            }
          })
          .catch((error: unknown) => {
            console.warn('Auth claims token refresh failed (non-fatal):', error);
          });
      }, delay);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    // Only need this on web to complete the redirect flow
    if (Platform.OS === 'web') {
      WebBrowser.maybeCompleteAuthSession();
    }
  }, []);

  const setupCompanyListener = useCallback((userData: User, isCurrent: () => boolean) => {
    const companyId = userData.companyId;
    if (!companyId) return () => undefined;

    setCompanyResolved(false);
    return onSnapshot(doc(db, 'companies', companyId), { includeMetadataChanges: true }, (companyDoc) => {
      if (!isCurrent()) return;
      const isAuthoritative = !companyDoc.metadata.fromCache;
      if (companyDoc.exists()) {
        const companyData = { ...companyDoc.data(), id: companyDoc.id } as Company;
        usePondStore.getState().switchAccount(companyId, companyData.timeZone, userData.uid);

        const previousCompanyJson = previousCompanyRef.current ? JSON.stringify(previousCompanyRef.current) : null;
        const nextCompanyJson = JSON.stringify(companyData);
        const companyChanged = previousCompanyJson !== nextCompanyJson;
        if (companyChanged) {
          previousCompanyRef.current = companyData;
          setCompany(companyData);
        }
        if (isAuthoritative) {
          maybeScheduleClaimsTokenRefresh(
            userData.uid,
            userData,
            isCurrent,
            companyData.ownerId === userData.uid,
          );
        }

        const userSignature = `${userData.uid}:${companyId}:${JSON.stringify(userData)}`;
        const userChanged = lastPersistedBootstrapUserRef.current !== null
          && lastPersistedBootstrapUserRef.current !== userSignature;
        if (companyChanged || userChanged) {
          lastPersistedBootstrapUserRef.current = userSignature;
          void persistAuthBootstrap(
            userData.uid,
            companyId,
            { ...userData },
            { ...companyData },
          ).catch((error) => console.error('[FarmCache] auth bootstrap persistence failed:', error));
        } else if (lastPersistedBootstrapUserRef.current === null) {
          lastPersistedBootstrapUserRef.current = userSignature;
        }

        const publicMemberCount = new Set([
          ...(Array.isArray(companyData.teamMembers) ? companyData.teamMembers : []),
          companyData.ownerId,
        ].filter((memberId): memberId is string => typeof memberId === 'string' && Boolean(memberId.trim()))).size;
        if ((isOwnerRole(userData.role) || companyData.ownerId === auth.currentUser?.uid)
          && (companyData.isPublicProfile === true || companyData.isSearchable === true)
          && publicMemberCountSyncRef.current.get(companyId) !== publicMemberCount) {
          publicMemberCountSyncRef.current.set(companyId, publicMemberCount);
          void syncPublicCompanyProfile(companyId, companyData).catch((error) => {
            publicMemberCountSyncRef.current.delete(companyId);
            console.log('Public company member count sync failed (non-critical):', error);
          });
        }

        if (!isValidTimeZone(companyData.timeZone)
          && companyData.ownerId === auth.currentUser?.uid
          && !timeZoneMigrationRef.current.has(companyId)) {
          timeZoneMigrationRef.current.add(companyId);
          const location = typeof companyData.primaryLocation === 'object'
            ? companyData.primaryLocation
            : companyData.locationData;

          void (async () => {
            const detectedTimeZone = location
              && Number.isFinite(location.latitude)
              && Number.isFinite(location.longitude)
              && (location.latitude !== 0 || location.longitude !== 0)
              ? await googlePlacesService.getTimeZone(location.latitude, location.longitude)
                .catch(() => getSystemTimeZone())
              : getSystemTimeZone();

            try {
              await updateDoc(doc(db, 'companies', companyId), {
                timeZone: resolveFarmTimeZone(detectedTimeZone),
                updatedAt: serverTimestamp(),
              });
            } catch (error) {
              timeZoneMigrationRef.current.delete(companyId);
              console.log('Company timezone migration failed (non-critical):', error);
            }
          })();
        }
        
        if (companyData.primaryLocation && typeof companyData.primaryLocation === 'string' && !companyData.locationData) {
          setTimeout(async () => {
            try {
              const locationData = convertStringToLocationData(companyData.primaryLocation as string);
              await updateDoc(doc(db, 'companies', companyId), { locationData, serviceRadius: 50 });
            } catch (error) {
              console.log('Background migration failed (non-critical):', error);
            }
          }, 2000);
        }
      } else if (isAuthoritative) {
        const currentStore = usePondStore.getState();
        if (currentStore.currentCompanyId === companyId && currentStore.farmCacheUserId === userData.uid) {
          currentStore.clearData();
        }
        setCachedFarmAvailable(false);
        if (previousCompanyRef.current !== null) {
          previousCompanyRef.current = null;
          setCompany(null);
        }
        lastPersistedBootstrapUserRef.current = null;
        void Promise.all([
          removeFarmCache(userData.uid, companyId),
          removeAuthBootstrap(userData.uid, companyId),
        ]).catch((error) => console.error('[FarmCache] invalidation failed:', error));
      }
      if (isAuthoritative) {
        setCompanyResolved(true);
        setCachedFarmAvailable(false);
      }
    }, (error: { code?: string }) => {
      if (!isCurrent()) return;
      console.error('Error listening to company data:', error);
      if (error.code === 'permission-denied') {
        const currentStore = usePondStore.getState();
        if (currentStore.currentCompanyId === companyId && currentStore.farmCacheUserId === userData.uid) {
          currentStore.clearData();
        }
        previousCompanyRef.current = null;
        lastPersistedBootstrapUserRef.current = null;
        setCompany(null);
        setCachedFarmAvailable(false);
        setCompanyResolved(true);
        void Promise.all([
          removeFarmCache(userData.uid, companyId),
          removeAuthBootstrap(userData.uid, companyId),
        ]).catch((cacheError) => console.error('[FarmCache] revocation cleanup failed:', cacheError));
      }
    });
  }, [maybeScheduleClaimsTokenRefresh]);

  useEffect(() => {
    let isMounted = true;
    let userUnsubscribe: (() => void) | null = null;
    let companyUnsubscribe: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      if (!isMounted) return;
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      setFarmStartupPreview(null);
      const generation = ++authGenerationRef.current;
      clearPendingTokenRefresh();
      userUnsubscribe?.();
      companyUnsubscribe?.();
      userUnsubscribe = null;
      companyUnsubscribe = null;

      clearAllAccountStores();
      setUser(null);
      previousCompanyRef.current = null;
      setCompany(null);
      setCachedFarmAvailable(false);
      setCompanyResolved(!firebaseUser);
      setInitializing(Boolean(firebaseUser));
      if (!firebaseUser) return;

      const uid = firebaseUser.uid;
      enableFarmCacheForUser(uid);
      const isCurrent = () => isMounted && generation === authGenerationRef.current && auth.currentUser?.uid === uid;
      let latestUserSnapshot = 0;
      let boundCompanyId: string | undefined;
      let confirmedCompanyId: string | null | undefined;
      let denied = false;
      let invalidatedLocalRestore = false;

      const invalidateFarm = (companyId: string) => {
        void Promise.all([
          removeFarmCache(uid, companyId),
          removeAuthBootstrap(uid, companyId),
        ]).catch(error => console.error('[FarmCache] startup invalidation failed:', error));
      };
      const mayRestore = (companyId: string) => isCurrent() && !denied && !invalidatedLocalRestore
        && (confirmedCompanyId === undefined || confirmedCompanyId === companyId);

      // The server starts reading the profile while the device restores its saved view.
      // Late disk work cannot outlive an auth generation or authoritative access loss.
      const restore = (async () => {
        const bootstrap = await loadActiveAuthBootstrap(uid);
        if (!isCurrent() || !bootstrap || bootstrap.userId !== uid) return;
        boundCompanyId = bootstrap.companyId;
        if (!mayRestore(boundCompanyId)) {
          invalidateFarm(boundCompanyId);
          return;
        }

        const companyId = bootstrap.companyId;
        let fullRestoreFinished = false;
        if (Platform.OS !== 'web' && canPreviewFarmStartup(bootstrap, firebaseUser)) {
          void loadFarmStartupPreview(uid, companyId).then(preview => {
            if (preview && !fullRestoreFinished && mayRestore(companyId)) {
              setFarmStartupPreview({ ...preview, companyName: String(bootstrap.company.companyName) });
            }
          });
        }

        const cacheHit = await hydrateFarmCache(
          uid, companyId, bootstrap.company.timeZone as string | undefined, () => mayRestore(companyId),
        ).finally(() => { fullRestoreFinished = true; });
        if (!mayRestore(companyId)) return;
        setFarmStartupPreview(null);
        if (cacheHit) {
          const cachedUser = bootstrap.user as unknown as User;
          const cachedCompany = bootstrap.company as unknown as Company;
          setUser(cachedUser);
          previousCompanyRef.current = cachedCompany;
          setCompany(cachedCompany);
          setCachedFarmAvailable(true);
          setInitializing(false);
        }
      })().catch(error => {
        console.error('[FarmCache] bootstrap failed:', error);
        if (isCurrent()) setFarmStartupPreview(null);
      });

      let permissionRetryAttempted = false;
      const subscribeToUserDoc = () => onSnapshot(
        doc(db, 'users', uid),
        { includeMetadataChanges: true },
        async (userDoc) => {
          if (!isCurrent()) return;
          const version = ++latestUserSnapshot;
          const userData = userDoc.exists() ? { ...userDoc.data(), id: userDoc.id, uid } as User : null;
          if (!userDoc.metadata.fromCache) {
            confirmedCompanyId = userData?.founderAccessSuspended ? null : userData?.companyId ?? null;
            if (boundCompanyId && !invalidatedLocalRestore && !mayRestore(boundCompanyId)) {
              invalidatedLocalRestore = true;
              setFarmStartupPreview(null);
              invalidateFarm(boundCompanyId);
            }
            if (userData) {
              maybeScheduleClaimsTokenRefresh(uid, userData, isCurrent);
            }
          }
          const isLatest = () => isCurrent() && version === latestUserSnapshot;
          await restore;
          if (!isLatest()) return;
          try {
            companyUnsubscribe?.();
            companyUnsubscribe = null;

            if (userData && !userData.founderAccessSuspended) {
              setUser(userData);
              if (userData.companyId) {
                const companyId = userData.companyId;
                const currentStore = usePondStore.getState();
                const sameCachedIdentity = currentStore.currentCompanyId === companyId
                  && currentStore.farmCacheUserId === uid && currentStore.farmCacheStatus === 'ready';

                if (!sameCachedIdentity) {
                  setCachedFarmAvailable(false);
                  previousCompanyRef.current = null;
                  setCompany(null);
                  setCompanyResolved(false);
                  const bootstrap = await loadCompanyAuthBootstrap(uid, companyId);
                  if (!isLatest()) return;
                  const cacheHit = await hydrateFarmCache(uid, companyId, bootstrap?.company.timeZone as string | undefined, isLatest);
                  if (!isLatest()) return;
                  if (cacheHit && bootstrap) {
                    const cachedCompany = bootstrap.company as unknown as Company;
                    previousCompanyRef.current = cachedCompany;
                    setCompany(cachedCompany);
                    setCachedFarmAvailable(true);
                    void persistAuthBootstrap(uid, companyId, { ...userData }, { ...cachedCompany })
                      .catch(error => console.error('[FarmCache] active binding update failed:', error));
                  }
                }

                companyUnsubscribe = setupCompanyListener(userData, isLatest);
              } else {
                const previousIdentity = usePondStore.getState();
                if (previousIdentity.currentCompanyId && previousIdentity.farmCacheUserId === uid) {
                  const previousCompanyId = previousIdentity.currentCompanyId;
                  previousIdentity.clearData();
                  invalidateFarm(previousCompanyId);
                }
                setCachedFarmAvailable(false);
                previousCompanyRef.current = null;
                setCompany(null);
                setCompanyResolved(true);
              }
            } else if (userData?.founderAccessSuspended) {
              clearAllAccountStores();
              setUser(null);
              setCachedFarmAvailable(false);
              previousCompanyRef.current = null;
              setCompany(null);
              setCompanyResolved(true);
            } else if (!userDoc.metadata.fromCache) {
              const newUser: User = {
                id: uid, uid, email: firebaseUser.email || '',
                hasCompletedSetup: false, joinedDate: new Date().toISOString(), lastActive: new Date().toISOString(),
              };
              await setDoc(doc(db, 'users', uid), newUser);
              if (!isLatest()) return;
              clearAllAccountStores();
              setCachedFarmAvailable(false);
              setUser(newUser);
              previousCompanyRef.current = null;
              setCompany(null);
              setCompanyResolved(true);
            }
          } catch (error) {
            console.error('Error processing user data:', error);
          } finally {
            if (isLatest()) setInitializing(false);
          }
        },
        (error: { code?: string }) => {
          console.error('Error listening to user data:', error);
          if (!isCurrent()) return;
          if (
            error.code === 'permission-denied'
            && !permissionRetryAttempted
            && typeof firebaseUser.getIdToken === 'function'
          ) {
            permissionRetryAttempted = true;
            userUnsubscribe?.();
            userUnsubscribe = null;
            void firebaseUser.getIdToken(true)
              .then(() => {
                if (!isCurrent()) return;
                userUnsubscribe = subscribeToUserDoc();
              })
              .catch(() => {
                if (!isCurrent()) return;
                latestUserSnapshot++;
                setFarmStartupPreview(null);
                denied = true;
                companyUnsubscribe?.();
                companyUnsubscribe = null;
                const companyId = boundCompanyId ?? usePondStore.getState().currentCompanyId;
                if (companyId) invalidateFarm(companyId);
                clearAllAccountStores();
                setCachedFarmAvailable(false);
                setUser(null);
                previousCompanyRef.current = null;
                setCompany(null);
                setCompanyResolved(true);
                setInitializing(false);
              });
            return;
          }
          latestUserSnapshot++;
          if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            setFarmStartupPreview(null);
            denied = true;
            companyUnsubscribe?.();
            companyUnsubscribe = null;
            const companyId = boundCompanyId ?? usePondStore.getState().currentCompanyId;
            if (companyId) invalidateFarm(companyId);
            clearAllAccountStores();
            setCachedFarmAvailable(false);
            setUser(null);
            previousCompanyRef.current = null;
            setCompany(null);
            setCompanyResolved(true);
            setInitializing(false);
          } else {
            // A connection error can still leave a valid offline farm on disk.
            void restore.then(() => { if (isCurrent()) setInitializing(false); });
          }
        },
      );
      userUnsubscribe = subscribeToUserDoc();
    });

    return () => {
      isMounted = false;
      clearPendingTokenRefresh();
      unsubscribe();
      userUnsubscribe?.();
      companyUnsubscribe?.();
    };
  }, [clearAllAccountStores, clearPendingTokenRefresh, maybeScheduleClaimsTokenRefresh, setupCompanyListener]);

  const refreshCompanyData = useCallback(async (overrideCompanyId?: string) => {
    const targetCompanyId = overrideCompanyId || user?.companyId;
    if (!targetCompanyId) return;
    try {
      const companyDoc = await getDoc(doc(db, 'companies', targetCompanyId));
      if (companyDoc.exists()) {
        const newCompanyData = companyDoc.data() as Company;
        if (JSON.stringify(previousCompanyRef.current) !== JSON.stringify(newCompanyData)) {
          previousCompanyRef.current = newCompanyData;
          setCompany(newCompanyData);
        }
        setCompanyResolved(true);
      } else {
        if (previousCompanyRef.current !== null) {
          previousCompanyRef.current = null;
          setCompany(null);
        }
        setCompanyResolved(true);
      }
    } catch (error) {
      console.error('Error refreshing company data:', error);
      throw error;
    }
  }, [user?.companyId]);

  const refreshUserData = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as User;
        setUser(userData);
        if (userData.companyId) await refreshCompanyData();
        else {
          previousCompanyRef.current = null;
          setCompany(null);
        }
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
      throw error;
    }
  }, [refreshCompanyData]);

  const signIn = async (email: string, password: string, inviteToken?: string, keepMeSignedIn: boolean = true) => {
    setLoading(true);
    try {
      try {
        let persistence;
        if (Platform.OS === 'web') {
          persistence = keepMeSignedIn ? browserLocalPersistence : browserSessionPersistence;
        } else {
          persistence = keepMeSignedIn ? undefined : inMemoryPersistence;
        }
        if (persistence) await setPersistence(auth, persistence);
      } catch (pError) {
        console.error('Error setting persistence:', pError);
      }
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      if (inviteToken) await processInviteAfterAuth(userCredential.user.uid, inviteToken);
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as User;
        setUser(userData);
        if (userData.companyId) await refreshCompanyData(userData.companyId);
      } else {
        const newUser: User = {
          id: userCredential.user.uid,
          uid: userCredential.user.uid,
          email: userCredential.user.email || email,
          hasCompletedSetup: false,
          joinedDate: new Date().toISOString(),
          lastActive: new Date().toISOString()
        };
        await setDoc(doc(db, 'users', userCredential.user.uid), newUser);
        setUser(newUser);
        previousCompanyRef.current = null;
        setCompany(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, inviteToken?: string, keepMeSignedIn: boolean = true) => {
    setLoading(true);
    try {
      try {
        let persistence;
        if (Platform.OS === 'web') {
          persistence = keepMeSignedIn ? browserLocalPersistence : browserSessionPersistence;
        } else {
          persistence = keepMeSignedIn ? undefined : inMemoryPersistence;
        }
        if (persistence) await setPersistence(auth, persistence);
      } catch (pError) {
        console.error('Error setting persistence:', pError);
      }
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const newUser: User = {
        id: userCredential.user.uid, uid: userCredential.user.uid, email,
        hasCompletedSetup: false, joinedDate: new Date().toISOString(), lastActive: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), newUser);
      await requestVerificationEmail(firebaseFunctions, currentLanguage);
      if (inviteToken) await processInviteAfterAuth(userCredential.user.uid, inviteToken);
    } finally {
      setLoading(false);
    }
  };

  const processInviteAfterAuth = async (userId: string, inviteToken: string) => {
    try {
      if (auth.currentUser?.uid !== userId) throw new Error('Authenticated user mismatch');
      await reload(auth.currentUser);
      if (!auth.currentUser.emailVerified) return;
      await auth.currentUser.getIdToken(true);
      const acceptCompanyInvite = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
      await acceptCompanyInvite({ inviteToken });
      await refreshUserData();
    } catch (error) {
      console.error('Error processing invite:', error);
      throw error;
    }
  };

  const signInWithGoogle = async (inviteToken?: string, idToken?: string) => {
    setLoading(true);
    try {
      if (Platform.OS === 'web') {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        if (inviteToken) await processInviteAfterAuth(result.user.uid, inviteToken);
        await refreshUserData();
      } else if (idToken) {
        // Native flow using the token provided by the component
        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);
        if (inviteToken) await processInviteAfterAuth(userCredential.user.uid, inviteToken);
        await refreshUserData();
      } else {
        throw new Error('Google Sign-In: Missing ID Token for Native platform');
      }
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    authGenerationRef.current += 1;
    setFarmStartupPreview(null);
    const userId = user?.uid ?? auth.currentUser?.uid;
    if (userId) {
      try {
        // Presence telemetry must never prevent offline sign-out.
        void updateDoc(doc(db, 'users', userId), { lastActive: serverTimestamp() })
          .catch(error => console.error('Error updating last active during sign out:', error));
      } catch (error) {
        console.error('Error updating last active during sign out:', error);
      }
    }
    try {
      if (userId) await clearUserFarmCaches(userId, true);
    } catch (error) {
      console.error('[FarmCache] logout cleanup failed:', error);
    }
    try {
      await firebaseSignOut(auth);
    } finally {
      setEmailVerified(false);
      clearAllAccountStores();
      setUser(null);
      previousCompanyRef.current = null;
      lastPersistedBootstrapUserRef.current = null;
      setCompany(null);
      setCachedFarmAvailable(false);
      setCompanyResolved(true);
    }
    // Redirection is handled automatically by RootLayoutNav based on auth state
  };

  const resendVerificationEmail = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Sign in to resend your verification email.');
    await reload(currentUser);
    if (currentUser.emailVerified) {
      setEmailVerified(true);
      throw new Error('Your email is already verified.');
    }
    await requestVerificationEmail(firebaseFunctions, currentLanguage);
  };

  const refreshEmailVerification = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return false;
    await reload(currentUser);
    setEmailVerified(currentUser.emailVerified);
    if (currentUser.emailVerified) await currentUser.getIdToken(true);
    return currentUser.emailVerified;
  };

  const completeRoleSelection = async (role: User['role']) => {
    if (!user) return;
    const updatedData: any = { role, lastActive: serverTimestamp() };
    if (role === 'consultant') updatedData.hasCompletedSetup = true;
    if (role && STAFF_SETUP_ROLES.includes(role)) updatedData.hasCompletedSetup = false;
    await updateDoc(doc(db, 'users', user.uid), updatedData);
    setUser({ ...user, ...updatedData });
  };

  const completeCompanySetup = async (companyData: CompanySetupData) => {
  if (!user || (user.role !== 'owner' && company?.ownerId !== user.uid)) {
    throw new Error('Only owners can set up a company');
  }
  if (!isCompanyProfileComplete(companyData)) {
    throw new Error('Complete all required farm details before continuing');
  }

  try {
    const resumableCompany = user.companyId && company?.ownerId === user.uid ? company : null;
    const companyRef = resumableCompany
      ? doc(db, 'companies', resumableCompany.id)
      : doc(collection(db, 'companies'));
    
    let primaryLocation: string | LocationData;
    let locationData: LocationData | undefined;

    // Handle different location data formats
    if (typeof companyData.primaryLocation === 'string') {
      // String location provided
      primaryLocation = companyData.primaryLocation;
      // Check if locationData was provided separately
      if (companyData.locationData) {
        locationData = companyData.locationData;
      }
    } else {
      // LocationData object provided as primaryLocation
      locationData = companyData.primaryLocation;
      primaryLocation = companyData.primaryLocation;
    }

    // Build the company document
    const newCompany: any = {
      ...(resumableCompany || {}),
      id: companyRef.id,
      companyName: companyData.companyName,
      primaryLocation: primaryLocation,
      country: companyData.country || (locationData?.country) || '',
      farmType: companyData.farmType,
      businessSize: companyData.businessSize || resumableCompany?.businessSize || 'medium',
      description: companyData.description,
      contactPhone: companyData.contactPhone,
      isPublicProfile: companyData.isPublicProfile,
      ownerId: user.uid,
      teamMembers: resumableCompany?.teamMembers?.includes(user.uid)
        ? resumableCompany.teamMembers
        : [user.uid],
      pendingInvites: resumableCompany?.pendingInvites || [],
      serviceRadius: companyData.serviceRadius || 50,
      isSearchable: true,
      timeZone: resolveFarmTimeZone(companyData.timeZone, getSystemTimeZone()),
      updatedAt: serverTimestamp(),
      ...(!resumableCompany ? { createdAt: serverTimestamp() } : {}),
    };

    // Add locationData if available
    if (locationData) {
      newCompany.locationData = locationData;
    }

    console.log('Creating company with data:', newCompany);

    // Company creation and the one-company account binding must commit together.
    const setupBatch = writeBatch(db);
    setupBatch.set(companyRef, newCompany, { merge: Boolean(resumableCompany) });
    setupBatch.update(doc(db, 'users', user.uid), {
      hasCompletedSetup: true,
      companyId: newCompany.id,
      lastActive: serverTimestamp()
    });
    await setupBatch.commit();
    await syncPublicCompanyProfile(companyRef.id, newCompany);

    console.log('Company created successfully with ID:', newCompany.id);

    // Update local state
    setUser({ ...user, hasCompletedSetup: true, companyId: newCompany.id });
    setCompanyResolved(true);
    
    // Trigger company data refresh
    await refreshCompanyData(newCompany.id);
  } catch (error) {
    console.error('Error in completeCompanySetup:', error);
    throw error;
  }
};

  const updateUserProfile = useCallback(async (profileData: ProfileUpdate) => {
    if (!user) throw new Error('User must be authenticated to update profile');
    try {
      const updateData: ProfileUpdate = {};
      if (profileData.name !== undefined) updateData.name = profileData.name;
      if (profileData.nickname !== undefined) updateData.nickname = profileData.nickname.trim();
      if (profileData.phone !== undefined) updateData.phone = profileData.phone;
      if (profileData.profileImage !== undefined) updateData.profileImage = profileData.profileImage;

      await updateDoc(doc(db, 'users', user.uid), { ...updateData, lastActive: serverTimestamp() });
      setUser(current => current?.uid === user.uid ? { ...current, ...updateData } : current);
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }, [user]);

  const requestToJoinCompany = useCallback(async (request: { companyId: string; requestedRole: StaffRole; message?: string }) => {
    if (!user) throw new Error('User must be authenticated to request joining a company');
    if (user.companyId) throw new Error('You are already part of a company');
    await ensureVerifiedEmail('Verification email sent. Verify your email before requesting company access.', currentLanguage);
    const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await teamAccess({ operation: 'createCompanyJoinRequest', ...request });
  }, [user, currentLanguage]);

  const searchCompanies = useCallback(async (searchTerm: string): Promise<CompanySearchResult[]> => {
    if (!searchTerm.trim()) return [];
    try {
      const companiesQuery = query(
        collection(db, 'publicCompanyProfiles'),
        where('isPublicProfile', '==', true),
        limit(50),
      );
      const companiesSnapshot = await getDocs(companiesQuery);
      const results: CompanySearchResult[] = [];

      companiesSnapshot.forEach((profileDoc) => {
        const companyData = profileDoc.data() as Partial<Company> & {
          companyId?: string;
          location?: string;
          publicMemberCount?: number;
        };
        const companyName = typeof companyData.companyName === 'string' ? companyData.companyName : '';
        if (companyName.toLowerCase().includes(searchTerm.toLowerCase())) {
          let region = '', country = '';
          if (companyData.locationData) {
            region = companyData.locationData.state || companyData.locationData.city || '';
            country = companyData.locationData.country || '';
          } else if (typeof companyData.primaryLocation === 'string') {
            const parts = companyData.primaryLocation.split(',');
            region = parts[0]?.trim() || '';
            country = parts[parts.length - 1]?.trim() || '';
          } else if (companyData.location) {
            const parts = companyData.location.split(',');
            region = parts[0]?.trim() || '';
            country = companyData.country || parts[parts.length - 1]?.trim() || '';
          }
          results.push({
            id: companyData.companyId || profileDoc.id, companyName, region, country,
            farmType: companyData.farmType || '', businessSize: companyData.businessSize || '',
            memberCount: typeof companyData.publicMemberCount === 'number' && Number.isFinite(companyData.publicMemberCount)
              ? Math.max(0, Math.floor(companyData.publicMemberCount))
              : 0,
            logo: companyData.logo, logoUrl: companyData.logoUrl,
          });
        }
      });
      return results;
    } catch (error) {
      console.error('Error searching companies:', error);
      throw error;
    }
  }, []);

  const getJoinRequests = useCallback(async (): Promise<JoinRequest[]> => {
    if (!user || !isOwnerRole(user.role) || !company) return [];
    try {
      const requestsQuery = query(collection(db, 'joinRequests'),
        where('companyId', '==', company.id), where('status', '==', 'pending')
      );
      const requestsSnapshot = await getDocs(requestsQuery);
      const requests: JoinRequest[] = [];
      requestsSnapshot.forEach((doc) => requests.push({ id: doc.id, ...doc.data() } as JoinRequest));
      return requests;
    } catch (error) {
      console.error('Error getting join requests:', error);
      return [];
    }
  }, [user, company]);

  const approveJoinRequest = useCallback(async (requestId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can approve join requests');
    try {
      await ensureVerifiedEmail('Verification email sent. Verify your email before approving team access.', currentLanguage);
      const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
      await teamAccess({ operation: 'processCompanyJoinRequest', requestId, decision: 'approve' });
      await refreshCompanyData();
    } catch (error) {
      console.error('Error approving join request:', error);
      throw error;
    }
  }, [user, company, refreshCompanyData, currentLanguage]);

  const rejectJoinRequest = useCallback(async (requestId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can reject join requests');
    try {
      await ensureVerifiedEmail('Verification email sent. Verify your email before managing team access.', currentLanguage);
      const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
      await teamAccess({ operation: 'processCompanyJoinRequest', requestId, decision: 'reject' });
    } catch (error) {
      console.error('Error rejecting join request:', error);
      throw error;
    }
  }, [user, company, currentLanguage]);

  const removeMember = useCallback(async (memberId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can remove members');
    if (memberId === user.uid) throw new Error('Cannot remove yourself');
    try {
      const memberDoc = await getDoc(doc(db, 'users', memberId));
      const memberRole = memberDoc.exists() ? (memberDoc.data() as User).role : undefined;
      if (isProtectedOwnerRole(memberRole) || memberId === company.ownerId) {
        throw new Error('Owners and co-owners cannot be removed from the team');
      }
      const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
      await teamAccess({ operation: 'removeCompanyMember', companyId: company.id, memberId });
      await refreshCompanyData();
    } catch (error) {
      console.error('Error removing member:', error);
      throw error;
    }
  }, [user, company, refreshCompanyData]);

  const requestCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can request company deletion');
    try {
      const teamAccess = httpsCallable<
        { operation: 'requestCompanyDeletion'; companyId: string },
        { success: boolean; status: string; approvedCount?: number; totalRequired?: number; approvedByIds?: string[]; requiredApproverIds?: string[] }
      >(firebaseFunctions, 'acceptCompanyInvite');
      const response = await teamAccess({ operation: 'requestCompanyDeletion', companyId: company.id });
      await refreshCompanyData();
      return response.data;
    } catch (error) {
      console.error('Error requesting company deletion:', error);
      throw error;
    }
  }, [user, company, refreshCompanyData]);

  const approveCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can approve company deletion');
    try {
      const teamAccess = httpsCallable<
        { operation: 'approveCompanyDeletion'; companyId: string },
        { success: boolean; status: string; approvedCount?: number; totalRequired?: number; approvedByIds?: string[] }
      >(firebaseFunctions, 'acceptCompanyInvite');
      const response = await teamAccess({ operation: 'approveCompanyDeletion', companyId: company.id });
      await refreshCompanyData();
      return response.data;
    } catch (error) {
      console.error('Error approving company deletion:', error);
      throw error;
    }
  }, [user, company, refreshCompanyData]);

  const cancelCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can cancel company deletion');
    try {
      const teamAccess = httpsCallable<
        { operation: 'cancelCompanyDeletion'; companyId: string },
        { success: boolean; status: string }
      >(firebaseFunctions, 'acceptCompanyInvite');
      const response = await teamAccess({ operation: 'cancelCompanyDeletion', companyId: company.id });
      await refreshCompanyData();
      return response.data;
    } catch (error) {
      console.error('Error cancelling company deletion:', error);
      throw error;
    }
  }, [user, company, refreshCompanyData]);

  const inviteTeamMember = useCallback(async (inviteData: { email: string; role: StaffRole; message?: string }): Promise<CompanyInviteResult> => {
    if (!user || !company || !isOwnerRole(user.role)) throw new Error('Only company owners and co-owners can send invitations');
    if (!auth.currentUser?.emailVerified) {
      if (auth.currentUser) await requestVerificationEmail(firebaseFunctions, currentLanguage);
      throw new Error('Verification email sent. Verify your email before creating invitations.');
    }
    await auth.currentUser.getIdToken(true);
    const createInvite = httpsCallable<
      { operation: 'createCompanyInvite'; companyId: string; email: string; role: StaffRole; message?: string },
      CompanyInviteResult
    >(firebaseFunctions, 'acceptCompanyInvite');
    const response = await createInvite({ operation: 'createCompanyInvite', companyId: company.id, ...inviteData });
    return response.data;
  }, [user, company, currentLanguage]);

  const getTeamMembers = useCallback(async (): Promise<TeamMember[]> => {
    if (!company) return [];
    const members: TeamMember[] = [];

    // Use a Set to avoid duplicates
    const allMemberIds = new Set<string>();
    
    // Always include the owner
    if (company.ownerId) {
      allMemberIds.add(company.ownerId);
    }
    
    // Add all other team members
    if (company.teamMembers && Array.isArray(company.teamMembers)) {
      company.teamMembers.forEach(id => allMemberIds.add(id));
    }

    const memberIds = Array.from(allMemberIds);
    const memberDocsPromise = Promise.all(
      memberIds.map(async (memberId): Promise<TeamMember | null> => {
        try {
          const memberDoc = await getDoc(doc(db, 'users', memberId));
          if (!memberDoc.exists()) return null;
          const memberData = memberDoc.data() as User;

          // Ensure owner role is correctly set even if missing in user doc
          const role = memberId === company.ownerId ? 'owner' : memberData.role;

          return {
            id: memberData.id,
            email: memberData.email,
            name: memberData.name || memberData.email.split('@')[0],
            role: (role || 'technician') as TeamMember['role'], // Default to technician if role is missing and not owner
            status: 'active',
            joinedDate: memberData.joinedDate || '',
            lastActive: memberData.lastActive,
          };
        } catch (error) {
          console.error(`Error loading member ${memberId}:`, error);
          return null;
        }
      }),
    );

    const invitesPromise = isOwnerRole(user?.role) && auth.currentUser?.emailVerified
      ? httpsCallable<
          { operation: 'listCompanyInvites'; companyId: string },
          { invites: { id: string; email: string; role: UserRole; status: string; createdAt: number | null }[] }
        >(firebaseFunctions, 'acceptCompanyInvite')({ operation: 'listCompanyInvites', companyId: company.id })
      : Promise.resolve(null);

    const [loadedMembers, invitesResponse] = await Promise.all([memberDocsPromise, invitesPromise]);
    loadedMembers.forEach((member) => {
      if (member) members.push(member);
    });

    if (isOwnerRole(user?.role) && company.pendingInvites && Array.isArray(company.pendingInvites)) {
      for (const invite of company.pendingInvites) {
        if (invite.status === 'pending') {
          members.push({
            id: `invite_${invite.inviteToken}`,
            email: invite.email,
            name: invite.email.split('@')[0],
            role: invite.role,
            status: 'pending',
            joinedDate: invite.inviteDate,
          });
        }
      }
    }
    if (invitesResponse) {
      invitesResponse.data.invites.forEach((invite) => {
        if (invite.status !== 'pending') return;
        members.push({
          id: `invite_${invite.id}`,
          email: invite.email,
          name: invite.email.split('@')[0],
          role: invite.role,
          status: 'pending',
          joinedDate: invite.createdAt ? new Date(invite.createdAt).toISOString() : '',
        });
      });
    }
    return members;
  }, [company, user?.role]);

  const acceptInvite = useCallback(async (inviteToken: string) => {
    if (!user) throw new Error('User must be authenticated to accept invitations');
    await processInviteAfterAuth(user.uid, inviteToken);
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (userDoc.exists()) setUser(userDoc.data() as User);
  }, [user]);

  const getCompanyLocationData = useCallback((): LocationData | null => {
    if (!company) return null;
    if (company.locationData) return company.locationData;
    if (typeof company.primaryLocation === 'string') return convertStringToLocationData(company.primaryLocation);
    if (typeof company.primaryLocation === 'object') return company.primaryLocation;
    return null;
  }, [company]);

  const getCompanyLocationString = useCallback((): string => {
    if (!company) return '';
    if (typeof company.primaryLocation === 'string') return company.primaryLocation;
    if (typeof company.primaryLocation === 'object') return company.primaryLocation.address;
    return '';
  }, [company]);

  // Company ownership is authoritative for farm companies, even if the user doc has a stale role.
  const effectiveRole = getEffectiveUserRole(user, company);
  const effectiveUser = useMemo<User | null>(() => {
    if (!user) return null;
    if (user.role === effectiveRole) return user;
    return {
      ...user,
      role: effectiveRole,
    };
  }, [user, effectiveRole]);

  // All hooks must be called before any conditional return
  const value: AuthContextType = useMemo(() => {
    return {
      user: effectiveUser,
      company,
      loading: loading || initializing || (emailVerified && !!effectiveUser?.companyId && !companyResolved && !cachedFarmAvailable),
      signIn,
      signUp,
      emailVerified,
      resendVerificationEmail,
      refreshEmailVerification,
      signInWithGoogle,
      signOut,
      completeRoleSelection,
      completeCompanySetup,
      updateUserProfile,
      inviteTeamMember,
      requestToJoinCompany,
      searchCompanies,
      getJoinRequests,
      approveJoinRequest,
      rejectJoinRequest,
      removeMember,
      requestCompanyDeletion,
      approveCompanyDeletion,
      cancelCompanyDeletion,
      getTeamMembers,
      acceptInvite,
      refreshUserData,
      refreshCompanyData,
      isAuthenticated: !!effectiveUser,
      needsRoleSelection: !!effectiveUser && !effectiveRole,
      needsSetup: !!effectiveUser && !!effectiveRole
        && !isUserOnboardingComplete(effectiveUser, company, companyResolved || cachedFarmAvailable),
      isBuyer: effectiveRole === 'buyer',
      isUsingCachedFarmData: cachedFarmAvailable && !companyResolved,
      farmStartupPreview: emailVerified && farmStartupPreview?.userId === auth.currentUser?.uid
        ? farmStartupPreview : null,
      isCompanyAuthoritativelyResolved: companyResolved,
      getCompanyLocationData,
      getCompanyLocationString,
    };
  }, [effectiveUser, effectiveRole, company, companyResolved, cachedFarmAvailable, farmStartupPreview, loading, initializing, emailVerified, currentLanguage, updateUserProfile, inviteTeamMember, requestToJoinCompany, searchCompanies,
       getJoinRequests, approveJoinRequest, rejectJoinRequest, removeMember, requestCompanyDeletion, approveCompanyDeletion, cancelCompanyDeletion, getTeamMembers, acceptInvite,
       refreshUserData, refreshCompanyData, getCompanyLocationData, getCompanyLocationString]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
