"use client";

import React, { createContext, useContext, useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  sendPasswordResetEmail,
  reload,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  browserPopupRedirectResolver,
  signInWithPopup,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc,
  serverTimestamp, onSnapshot, deleteField, writeBatch
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth, db } from '@/lib/firebase';
import { clearWebSessionCache } from '@/lib/webSessionCache';
import { useLanguage } from '@/contexts/LanguageContext';
import { requestVerificationEmail } from '../../../shared/verificationEmailClient';
import { syncPublicCompanyMemberCount, syncPublicCompanyProfile } from '@/lib/publicCompanyProfile';
import { removeUndefinedFields } from '@/lib/firestoreData';
import { getLocationTimeZone } from '@/lib/googlePlacesClient';
import { trackSignUp } from '@/lib/googleTag';
import { getSystemTimeZone, isValidTimeZone, resolveFarmTimeZone } from '../../../shared/farmDate';
import { isCompanyProfileComplete, isUserOnboardingComplete } from '../../../shared/onboarding';
import type { FarmPermissionOverrides } from '../../../shared/permissions';

type UserRole = 'owner' | 'co-owner' | 'technician' | 'manager' | 'admin' | 'buyer' | 'mechanic' | 'consultant';
type StaffRole = 'co-owner' | 'manager' | 'technician' | 'admin' | 'mechanic';

const OWNER_ROLES: UserRole[] = ['owner', 'co-owner'];
const isOwnerRole = (role?: UserRole | null) => !!role && OWNER_ROLES.includes(role);

const AUTH_NETWORK_RETRY_DELAY_MS = 450;
const AUTH_OFFLINE_WAIT_MS = 4000;

const isAuthNetworkRequestFailed = (error: unknown): error is { code: string } =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code?: unknown }).code === 'auth/network-request-failed';

const waitForAuthNetworkRecovery = async () => {
  if (typeof window === 'undefined') return;

  if (!window.navigator.onLine) {
    await new Promise<void>((resolve) => {
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        window.removeEventListener('online', finish);
        resolve();
      };

      const timeoutId = window.setTimeout(finish, AUTH_OFFLINE_WAIT_MS);
      window.addEventListener('online', finish, { once: true });
    });
  }

  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, AUTH_NETWORK_RETRY_DELAY_MS);
  });
};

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

const getEffectiveUserRole = (user: User | null, company: Company | null): User['role'] | undefined => {
  if (!user) return undefined;
  const ownsFarmCompany = company?.ownerId === user.uid && company?.farmType !== 'buyer';
  return ownsFarmCompany ? 'owner' : user.role;
};

interface User {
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

interface Company {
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
  primaryLocation?: { address?: string } | string;
  farmType?: string;
  businessSize?: string;
  memberCount: number;
}

interface CompanySetupData {
  companyName: string;
  primaryLocation: Company['primaryLocation'];
  farmType: string;
  businessSize?: 'small' | 'medium' | 'large' | 'enterprise';
  description: string;
  contactPhone: string;
  isPublicProfile: boolean;
  isSearchable?: boolean;
  timeZone?: string;
  [key: string]: unknown;
}

interface AuthContextType {
  user: User | null;
  company: Company | null;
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

let lastResolvedAuthState: {
  initialized: boolean;
  uid: string | null;
  user: User | null;
  company: Company | null;
  companyResolved: boolean;
} = {
  initialized: false,
  uid: null,
  user: null,
  company: null,
  companyResolved: true,
};

const isModuleCacheValid = (currentUid: string | null): boolean => {
  if (!lastResolvedAuthState.initialized) return false;
  if (!currentUid) {
    return lastResolvedAuthState.user === null;
  }
  if (lastResolvedAuthState.user?.uid !== currentUid) return false;
  if (lastResolvedAuthState.uid && lastResolvedAuthState.uid !== currentUid) return false;
  if (lastResolvedAuthState.user?.companyId) {
    if (lastResolvedAuthState.company && lastResolvedAuthState.company.id !== lastResolvedAuthState.user.companyId) {
      return false;
    }
  }
  return true;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const firebaseFunctions = getFunctions(app);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentLanguage } = useLanguage();
  const currentFirebaseUid = auth.currentUser?.uid ?? null;
  const moduleCacheValid = isModuleCacheValid(currentFirebaseUid);
  const initialUser = moduleCacheValid ? lastResolvedAuthState.user : null;
  const initialCompany = moduleCacheValid ? lastResolvedAuthState.company : null;

  const [user, setUser] = useState<User | null>(() => initialUser);
  const [emailVerified, setEmailVerified] = useState(() => auth.currentUser?.emailVerified ?? false);
  const [company, setCompany] = useState<Company | null>(() => initialCompany);
  const [companyResolved, setCompanyResolved] = useState(() => !initialUser?.companyId);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const initialAuthUidRef = useRef<string | null>(initialUser?.uid ?? null);
  const authSessionRef = useRef<number>(0);
  const companySessionRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const timeZoneMigrationRef = useRef<Set<string>>(new Set());
  const publicMemberCountSyncRef = useRef<Map<string, number>>(new Map());
  const router = useRouter();
  const cacheIdentityRef = useRef<string | null>(null);
  const cacheIdentity = user && company ? JSON.stringify([user.uid, user.companyId, user.role, user.permissionOverrides, user.founderAccessSuspended, company.id, company.ownerId, company.teamMembers]) : null;
  useLayoutEffect(() => {
    if (cacheIdentityRef.current !== cacheIdentity) {
      clearWebSessionCache();
      cacheIdentityRef.current = cacheIdentity;
    }
  }, [cacheIdentity]);

  const setupCompanyListener = useCallback((companyId: string, canSyncPublicProfile: boolean, authSessionId: number) => {
    const companySessionId = ++companySessionRef.current;

    // Starting company listener marks pending and clears mismatched company.
    setCompanyResolved(false);
    setCompany((prev) => (prev?.id === companyId ? prev : null));

    return onSnapshot(doc(db, 'companies', companyId), { includeMetadataChanges: true }, (companyDoc) => {
      if (!isMountedRef.current || authSessionRef.current !== authSessionId || companySessionRef.current !== companySessionId) {
        return;
      }

      const isFromCache = Boolean(companyDoc.metadata?.fromCache);

      if (companyDoc.exists()) {
        const companyData = companyDoc.data() as Company;
        const fullCompany = { ...companyData, id: companyData.id || companyDoc.id };
        setCompany(fullCompany);

        // Cached COMPLETE user/company must ALSO remain provisional; only !metadata.fromCache clears initializing/companyResolved.
        if (!isFromCache) {
          setCompanyResolved(true);
        }

        const publicMemberCount = new Set([
          ...(Array.isArray(companyData.teamMembers) ? companyData.teamMembers : []),
          companyData.ownerId,
        ].filter((memberId): memberId is string => typeof memberId === 'string' && Boolean(memberId.trim()))).size;

        if ((canSyncPublicProfile || companyData.ownerId === auth.currentUser?.uid)
          && (companyData.isPublicProfile === true || companyData.isSearchable === true)
          && publicMemberCountSyncRef.current.get(companyId) !== publicMemberCount) {
          publicMemberCountSyncRef.current.set(companyId, publicMemberCount);
          void syncPublicCompanyMemberCount(companyId, companyData).catch((error) => {
            if (!isMountedRef.current || authSessionRef.current !== authSessionId || companySessionRef.current !== companySessionId) {
              return;
            }
            publicMemberCountSyncRef.current.delete(companyId);
            console.warn('Public company member count sync failed:', error);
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
            const fallbackTimeZone = getSystemTimeZone();
            const detectedTimeZone = location
              && Number.isFinite(location.latitude)
              && Number.isFinite(location.longitude)
              && (location.latitude !== 0 || location.longitude !== 0)
              ? await getLocationTimeZone(location.latitude as number, location.longitude as number)
                .catch(() => fallbackTimeZone)
              : fallbackTimeZone;

            if (!isMountedRef.current || authSessionRef.current !== authSessionId || companySessionRef.current !== companySessionId) {
              return;
            }

            await updateDoc(doc(db, 'companies', companyId), {
              timeZone: resolveFarmTimeZone(detectedTimeZone, fallbackTimeZone),
              updatedAt: serverTimestamp(),
            });
          })().catch((error) => {
            if (!isMountedRef.current || authSessionRef.current !== authSessionId || companySessionRef.current !== companySessionId) {
              return;
            }
            timeZoneMigrationRef.current.delete(companyId);
            console.warn('Company timezone migration failed:', error);
          });
        }
      } else {
        // Cache-only missing company remains unresolved.
        if (isFromCache) {
          return;
        }
        // Server-confirmed absence:
        setCompany(null);
        setCompanyResolved(true);
      }
    }, (error) => {
      if (!isMountedRef.current || authSessionRef.current !== authSessionId || companySessionRef.current !== companySessionId) {
        return;
      }
      companySessionRef.current += 1;
      // Listener permission errors clear inaccessible/stale state and terminate loading without profile writes.
      console.error('Company listener error:', error);
      setCompany(null);
      setCompanyResolved(true);
    });
  }, []);

  useEffect(() => {
    if (initializing) return;
    lastResolvedAuthState = {
      initialized: true,
      uid: user?.uid ?? null,
      user,
      company,
      companyResolved,
    };
  }, [company, companyResolved, initializing, user]);

  useEffect(() => {
    isMountedRef.current = true;
    let userUnsubscribe: (() => void) | null = null;
    let companyUnsubscribe: (() => void) | null = null;
    let currentCompanyId: string | null = null;
    let currentCompanyCanSync = false;
    let activeAuthUid: string | null = initialAuthUidRef.current;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
      clearWebSessionCache();
      const authSessionId = ++authSessionRef.current;
      companySessionRef.current += 1;

      // Clean up previous listeners
      if (userUnsubscribe) userUnsubscribe();
      if (companyUnsubscribe) companyUnsubscribe();
      userUnsubscribe = null;
      companyUnsubscribe = null;
      currentCompanyId = null;
      currentCompanyCanSync = false;

      setEmailVerified(Boolean(firebaseUser?.emailVerified));

      if (firebaseUser) {
        // Validate against previous UID; restart initialization and clear incompatible state at UID change.
        if (activeAuthUid !== firebaseUser.uid) {
          setUser(null);
          setCompany(null);
          setCompanyResolved(true);
          setInitializing(true);
          lastResolvedAuthState = {
            initialized: false,
            uid: null,
            user: null,
            company: null,
            companyResolved: true,
          };
        } else {
          // Same-UID module cache can display data but restart server readiness at subscription.
          setInitializing(true);
        }
        activeAuthUid = firebaseUser.uid;

        // Real-time listener for User Doc with metadata changes enabled
        userUnsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), { includeMetadataChanges: true }, (uDoc) => {
          if (!isMountedRef.current || authSessionRef.current !== authSessionId) return;

          const isFromCache = Boolean(uDoc.metadata?.fromCache);

          if (uDoc.exists()) {
            const userData = uDoc.data() as User;
            setUser(userData);

            // Manage Company Listener
            const canSyncPublicProfile = isOwnerRole(userData.role);
            if (userData.companyId
              && (userData.companyId !== currentCompanyId || canSyncPublicProfile !== currentCompanyCanSync)) {
              companySessionRef.current += 1;
              if (companyUnsubscribe) companyUnsubscribe();
              currentCompanyId = userData.companyId;
              currentCompanyCanSync = canSyncPublicProfile;
              companyUnsubscribe = setupCompanyListener(userData.companyId, canSyncPublicProfile, authSessionId);
            } else if (!userData.companyId) {
              companySessionRef.current += 1;
              if (companyUnsubscribe) companyUnsubscribe();
              companyUnsubscribe = null;
              currentCompanyId = null;
              currentCompanyCanSync = false;
              setCompany(null);
              setCompanyResolved(true);
            }

            // Cached COMPLETE user/company must ALSO remain provisional; only !metadata.fromCache clears initializing/companyResolved.
            if (!isFromCache) {
              setInitializing(false);
            }
          } else {
            // Cache-only missing user snapshot stays unresolved, NEVER creates/merges incomplete profile.
            if (isFromCache) {
              return;
            }

            // Only server-confirmed absence creates sanitized new profile.
            companySessionRef.current += 1;
            if (companyUnsubscribe) companyUnsubscribe();
            companyUnsubscribe = null;
            currentCompanyId = null;
            currentCompanyCanSync = false;
            const newUser: User = {
              id: firebaseUser.uid,
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: firebaseUser.displayName || undefined,
              profileImage: firebaseUser.photoURL || undefined,
              hasCompletedSetup: false,
              joinedDate: new Date().toISOString(),
              lastActive: new Date().toISOString(),
            };
            setUser(newUser);
            setCompany(null);
            setCompanyResolved(true);
            void setDoc(doc(db, 'users', firebaseUser.uid), removeUndefinedFields(newUser), { merge: true }).catch((error) => {
              console.error('User profile creation failed:', error);
            });
            setInitializing(false);
          }
        }, (error) => {
          if (!isMountedRef.current || authSessionRef.current !== authSessionId) return;
          authSessionRef.current += 1;
          if (userUnsubscribe) userUnsubscribe();
          userUnsubscribe = null;
          // Listener permission errors clear inaccessible/stale state and terminate loading without profile writes.
          console.error('User listener error:', error);
          companySessionRef.current += 1;
          if (companyUnsubscribe) companyUnsubscribe();
          companyUnsubscribe = null;
          currentCompanyId = null;
          currentCompanyCanSync = false;
          setUser(null);
          setCompany(null);
          setCompanyResolved(true);
          setInitializing(false);
        });
      } else {
        activeAuthUid = null;
        setUser(null);
        setCompany(null);
        setCompanyResolved(true);
        setInitializing(false);
        lastResolvedAuthState = {
          initialized: true,
          uid: null,
          user: null,
          company: null,
          companyResolved: true,
        };
      }
    });

    return () => {
      isMountedRef.current = false;
      authSessionRef.current += 1;
      companySessionRef.current += 1;
      unsubscribe();
      if (userUnsubscribe) userUnsubscribe();
      if (companyUnsubscribe) companyUnsubscribe();
    };
  }, [setupCompanyListener]);

  const acceptInviteAfterAuth = async (inviteToken?: string) => {
    if (!inviteToken) return;
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('You must be signed in.');
    await reload(currentUser);
    if (!currentUser.emailVerified) return;
    await currentUser.getIdToken(true);
    const acceptCompanyInvite = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await acceptCompanyInvite({ inviteToken });
  };

  const signIn = async (email: string, password: string, inviteToken?: string) => {
    setLoading(true);
    try {
      const normalizedEmail = email.trim();

      try {
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      } catch (error) {
        if (!isAuthNetworkRequestFailed(error)) throw error;
        await waitForAuthNetworkRecovery();
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      }

      await acceptInviteAfterAuth(inviteToken);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, name: string, inviteToken?: string) => {
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const newUser: User = {
        id: userCredential.user.uid,
        uid: userCredential.user.uid,
        email,
        name,
        hasCompletedSetup: false,
        joinedDate: new Date().toISOString(),
        lastActive: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), newUser);
      trackSignUp('email');
      await requestVerificationEmail(firebaseFunctions, currentLanguage);
      if (inviteToken) await acceptInviteAfterAuth(inviteToken);
      if (inviteToken) {
        const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
        setUser(userDoc.exists() ? userDoc.data() as User : newUser);
      } else {
        setUser(newUser);
      }
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (inviteToken?: string) => {
    setLoading(true);
    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver);
      const userRef = doc(db, 'users', credential.user.uid);
      const existingUser = await getDoc(userRef);
      if (existingUser.exists()) {
        await setDoc(userRef, { lastActive: new Date().toISOString() }, { merge: true });
      } else {
        await setDoc(userRef, {
          id: credential.user.uid,
          uid: credential.user.uid,
          email: credential.user.email || '',
          ...(credential.user.displayName ? { name: credential.user.displayName } : {}),
          ...(credential.user.photoURL ? { profileImage: credential.user.photoURL } : {}),
          hasCompletedSetup: false,
          joinedDate: new Date().toISOString(),
          lastActive: new Date().toISOString(),
        }, { merge: true });
      }
      await acceptInviteAfterAuth(inviteToken);
      if (getAdditionalUserInfo(credential)?.isNewUser) trackSignUp('Google');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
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

  const signOut = async () => {
    await firebaseSignOut(auth);
    authSessionRef.current += 1;
    companySessionRef.current += 1;
    setEmailVerified(false);
    lastResolvedAuthState = {
      initialized: true,
      uid: null,
      user: null,
      company: null,
      companyResolved: true,
    };
    setUser(null);
    setCompany(null);
    setCompanyResolved(true);
    setInitializing(false);
    router.push('/auth');
  };

  const completeRoleSelection = async (role: UserRole) => {
    if (!user) return;
    const updatedData = { role, ...(role === 'consultant' ? { hasCompletedSetup: true } : {}), lastActive: serverTimestamp() };
    await updateDoc(doc(db, 'users', user.uid), updatedData);
    setUser({ ...user, ...updatedData, lastActive: new Date().toISOString() });
  };

  const resetRoleSelection = async () => {
    if (!user || user.companyId || user.hasCompletedSetup) return;
    await updateDoc(doc(db, 'users', user.uid), {
      role: deleteField(),
      lastActive: serverTimestamp(),
    });
    setUser({ ...user, role: undefined, lastActive: new Date().toISOString() });
  };

  const completeCompanySetup = async (companyData: CompanySetupData) => {
    if (!user) return;
    if (user.role !== 'owner' && company?.ownerId !== user.uid) throw new Error('Only owners can set up a company');
    if (!isCompanyProfileComplete(companyData)) {
      throw new Error('Complete all required farm details before continuing');
    }
    try {
      const resumableCompany = user.companyId && company?.ownerId === user.uid ? company : null;
      const companyRef = resumableCompany
        ? doc(db, 'companies', resumableCompany.id)
        : doc(collection(db, 'companies'));
      const newCompany = {
        ...(resumableCompany || {}),
        ...companyData,
        businessSize: companyData.businessSize || resumableCompany?.businessSize || 'medium',
        timeZone: resolveFarmTimeZone(companyData.timeZone, getSystemTimeZone()),
        id: companyRef.id,
        ownerId: user.uid,
        teamMembers: resumableCompany?.teamMembers?.includes(user.uid)
          ? resumableCompany.teamMembers
          : [user.uid],
        isSearchable: companyData.isSearchable ?? companyData.isPublicProfile ?? true,
        updatedAt: serverTimestamp(),
        ...(!resumableCompany ? { createdAt: serverTimestamp() } : {}),
      };
      const setupBatch = writeBatch(db);
      setupBatch.set(companyRef, newCompany, { merge: Boolean(resumableCompany) });
      setupBatch.update(doc(db, 'users', user.uid), {
        companyId: companyRef.id,
        hasCompletedSetup: true,
      });
      await setupBatch.commit();
      await syncPublicCompanyProfile(companyRef.id, newCompany);
      setUser({ ...user, companyId: companyRef.id, hasCompletedSetup: true });
      setCompany({ ...(newCompany as Company), id: companyRef.id });
      setCompanyResolved(true);
    } catch (error) {
      console.error('Error in completeCompanySetup:', error);
      throw error;
    }
  };

  const refreshCompanyData = useCallback(async () => {
    const companyId = user?.companyId || company?.id;
    if (!companyId) return;
    const companyDoc = await getDoc(doc(db, 'companies', companyId));
    setCompany(companyDoc.exists() ? { ...(companyDoc.data() as Company), id: companyDoc.id } : null);
    setCompanyResolved(true);
  }, [company?.id, user?.companyId]);

  const requestToJoinCompany = useCallback(async (request: { companyId: string; requestedRole: StaffRole; message?: string }) => {
    if (!user) throw new Error('User must be authenticated to request joining a company');
    if (user.companyId) throw new Error('You are already part of a company');
    await ensureVerifiedEmail('Verification email sent. Verify your email before requesting company access.', currentLanguage);
    const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await teamAccess({ operation: 'createCompanyJoinRequest', ...request });
  }, [user, currentLanguage]);

  const searchCompanies = useCallback(async (searchTerm: string): Promise<CompanySearchResult[]> => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) return [];

    const publicSnapshot = await getDocs(query(collection(db, 'publicCompanyProfiles'), where('isPublicProfile', '==', true)));
    const farms: CompanySearchResult[] = [];
    const seenCompanyIds = new Set<string>();

    publicSnapshot.docs.forEach((companyDoc) => {
      if (seenCompanyIds.has(companyDoc.id)) return;
      seenCompanyIds.add(companyDoc.id);
      const data = companyDoc.data() as Partial<Company> & {
        companyId?: string;
        location?: string;
        publicMemberCount?: number;
      };
      if (!data.companyName?.toLowerCase().includes(normalizedSearch)) return;
      farms.push({
        id: data.companyId || companyDoc.id,
        companyName: data.companyName,
        primaryLocation: data.primaryLocation || data.location || undefined,
        farmType: data.farmType,
        businessSize: data.businessSize,
        memberCount: typeof data.publicMemberCount === 'number' && Number.isFinite(data.publicMemberCount)
          ? Math.max(0, Math.floor(data.publicMemberCount))
          : 0,
      });
    });
    return farms;
  }, []);

  const getJoinRequests = useCallback(async (): Promise<JoinRequest[]> => {
    if (!user || !isOwnerRole(user.role) || !company) return [];

    const requestsQuery = query(
      collection(db, 'joinRequests'),
      where('companyId', '==', company.id),
      where('status', '==', 'pending')
    );
    const requestsSnapshot = await getDocs(requestsQuery);
    return requestsSnapshot.docs.map((requestDoc) => ({
      id: requestDoc.id,
      ...requestDoc.data(),
    } as JoinRequest));
  }, [company, user]);

  const approveJoinRequest = useCallback(async (requestId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can approve join requests');
    await ensureVerifiedEmail('Verification email sent. Verify your email before approving team access.', currentLanguage);
    const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await teamAccess({ operation: 'processCompanyJoinRequest', requestId, decision: 'approve' });
    await refreshCompanyData();
  }, [company, refreshCompanyData, user, currentLanguage]);

  const rejectJoinRequest = useCallback(async (requestId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can reject join requests');
    await ensureVerifiedEmail('Verification email sent. Verify your email before managing team access.', currentLanguage);
    const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await teamAccess({ operation: 'processCompanyJoinRequest', requestId, decision: 'reject' });
  }, [company, user, currentLanguage]);

  const removeMember = useCallback(async (memberId: string) => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can remove members');
    if (memberId === user.uid) throw new Error('You cannot remove yourself');
    const memberSnapshot = await getDoc(doc(db, 'users', memberId));
    const memberRole = memberSnapshot.exists() ? (memberSnapshot.data() as User).role : undefined;
    if (isOwnerRole(memberRole) || memberId === company.ownerId) throw new Error('Owners and co-owners cannot be removed');
    const teamAccess = httpsCallable(firebaseFunctions, 'acceptCompanyInvite');
    await teamAccess({ operation: 'removeCompanyMember', companyId: company.id, memberId });
    await refreshCompanyData();
  }, [company, refreshCompanyData, user]);

  const requestCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can request company deletion');
    const teamAccess = httpsCallable<
      { operation: 'requestCompanyDeletion'; companyId: string },
      { success: boolean; status: string; approvedCount?: number; totalRequired?: number; approvedByIds?: string[]; requiredApproverIds?: string[] }
    >(firebaseFunctions, 'acceptCompanyInvite');
    const response = await teamAccess({ operation: 'requestCompanyDeletion', companyId: company.id });
    await refreshCompanyData();
    return response.data;
  }, [company, refreshCompanyData, user]);

  const approveCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can approve company deletion');
    const teamAccess = httpsCallable<
      { operation: 'approveCompanyDeletion'; companyId: string },
      { success: boolean; status: string; approvedCount?: number; totalRequired?: number; approvedByIds?: string[] }
    >(firebaseFunctions, 'acceptCompanyInvite');
    const response = await teamAccess({ operation: 'approveCompanyDeletion', companyId: company.id });
    await refreshCompanyData();
    return response.data;
  }, [company, refreshCompanyData, user]);

  const cancelCompanyDeletion = useCallback(async () => {
    if (!user || !isOwnerRole(user.role) || !company) throw new Error('Only company owners and co-owners can cancel company deletion');
    const teamAccess = httpsCallable<
      { operation: 'cancelCompanyDeletion'; companyId: string },
      { success: boolean; status: string }
    >(firebaseFunctions, 'acceptCompanyInvite');
    const response = await teamAccess({ operation: 'cancelCompanyDeletion', companyId: company.id });
    await refreshCompanyData();
    return response.data;
  }, [company, refreshCompanyData, user]);

  const value = useMemo(() => {
    const effectiveRole = getEffectiveUserRole(user, company);
    const effectiveUser = user ? { ...user, role: effectiveRole } : null;
    const companyLoading = !!user?.companyId && !companyResolved;
    const onboardingResolved = !user?.companyId || companyResolved;
    return {
    user: effectiveUser,
    company,
    loading: loading || initializing,
    companyLoading,
    signIn,
    signInWithGoogle,
    signUp,
    resetPassword,
    emailVerified,
    resendVerificationEmail,
    refreshEmailVerification,
    signOut,
    completeRoleSelection,
    resetRoleSelection,
    completeCompanySetup,
    requestToJoinCompany,
    searchCompanies,
    getJoinRequests,
    approveJoinRequest,
    rejectJoinRequest,
    removeMember,
    requestCompanyDeletion,
    approveCompanyDeletion,
    cancelCompanyDeletion,
    refreshCompanyData,
    isAuthenticated: !!user,
    needsRoleSelection: !!user && !effectiveRole,
    needsSetup: !!effectiveUser
      && !!effectiveRole
      && onboardingResolved
      && !isUserOnboardingComplete(effectiveUser, company, companyResolved),
    isBuyer: effectiveRole === 'buyer',
  };
  }, [user, company, companyResolved, loading, initializing, emailVerified, currentLanguage, requestToJoinCompany, searchCompanies, getJoinRequests, approveJoinRequest, rejectJoinRequest, removeMember, requestCompanyDeletion, approveCompanyDeletion, cancelCompanyDeletion, refreshCompanyData]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
