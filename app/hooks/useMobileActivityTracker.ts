import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  collection,
  doc,
  increment,
  serverTimestamp,
  setDoc,
  type DocumentReference,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { getFarmDateKey } from '../../shared/farmDate';

const HEARTBEAT_MS = 2 * 60 * 1000;

const getElapsedSeconds = (fromMs: number | null, toMs: number) => {
  if (!fromMs || toMs <= fromMs) return 0;
  return Math.floor((toMs - fromMs) / 1000);
};

export const useMobileActivityTracker = () => {
  const { user, company, isAuthenticated, needsRoleSelection, needsSetup, isBuyer } = useAuth();
  const sessionRef = useRef<DocumentReference | null>(null);
  const sessionOwnerRef = useRef<{ companyId: string; userId: string } | null>(null);
  const lastFlushMsRef = useRef<number | null>(null);
  const sessionDurationSecondsRef = useRef(0);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appIsActiveRef = useRef(AppState.currentState === 'active');

  const userId = user?.uid ?? null;
  const companyId = company?.id ?? null;

  const metadataRef = useRef({
    userName: user?.name,
    userEmail: user?.email,
    userRole: user?.role ?? null,
    companyTimeZone: company?.timeZone,
  });
  metadataRef.current = {
    userName: user?.name,
    userEmail: user?.email,
    userRole: user?.role ?? null,
    companyTimeZone: company?.timeZone,
  };

  const canTrack = Boolean(Platform.OS !== 'web'
    && isAuthenticated
    && !needsRoleSelection
    && !needsSetup
    && !isBuyer
    && userId
    && companyId
    && user?.role !== 'buyer');

  const clearHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const flushSession = useCallback(async (endSession = false) => {
    const activeSessionRef = sessionRef.current;
    const owner = sessionOwnerRef.current;
    if (!activeSessionRef || !owner) return;

    const nowMs = Date.now();
    const elapsedSeconds = getElapsedSeconds(lastFlushMsRef.current, nowMs);
    if (elapsedSeconds > 0) {
      sessionDurationSecondsRef.current += elapsedSeconds;
      lastFlushMsRef.current = nowMs;
    }

    const sessionUpdate = {
      lastSeenAt: serverTimestamp(),
      durationSeconds: sessionDurationSecondsRef.current,
      status: endSession ? 'ended' : 'active',
      updatedAt: serverTimestamp(),
      ...(endSession ? { endedAt: serverTimestamp() } : {}),
    };

    const writes = [
      setDoc(activeSessionRef, sessionUpdate, { merge: true }),
    ];

    const { userName, userEmail, userRole, companyTimeZone } = metadataRef.current;
    const dateKey = getFarmDateKey(new Date(nowMs), companyTimeZone);
    const dailySummaryRef = doc(db, 'companies', owner.companyId, 'userActivityDaily', `${dateKey}_${owner.userId}`);
    if (elapsedSeconds > 0) {
      writes.push(setDoc(dailySummaryRef, {
        companyId: owner.companyId,
        userId: owner.userId,
        userName: userName || userEmail?.split('@')[0] || 'User',
        userEmail: userEmail || '',
        role: userRole,
        platform: 'mobile',
        dateKey,
        totalSeconds: increment(elapsedSeconds),
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true }));
    }

    try {
      await Promise.all(writes);
    } catch (error) {
      console.log('Activity tracking update failed:', error);
    }
  }, []);

  const endCurrentSession = useCallback(async () => {
    clearHeartbeat();
    const activeSessionRef = sessionRef.current;
    if (!activeSessionRef) return;

    await flushSession(true);
    if (sessionRef.current === activeSessionRef) {
      sessionRef.current = null;
      sessionOwnerRef.current = null;
      lastFlushMsRef.current = null;
      sessionDurationSecondsRef.current = 0;
    }
  }, [clearHeartbeat, flushSession]);

  useEffect(() => {
    if (!canTrack || !companyId || !userId) {
      void endCurrentSession();
      return;
    }

    let cancelled = false;
    const startSession = async () => {
      if (cancelled || sessionRef.current) return;

      const now = new Date();
      const sessionDocRef = doc(collection(db, 'companies', companyId, 'userActivitySessions'));
      const { userName, userEmail, userRole, companyTimeZone } = metadataRef.current;
      const dateKey = getFarmDateKey(now, companyTimeZone);
      const dailySummaryRef = doc(db, 'companies', companyId, 'userActivityDaily', `${dateKey}_${userId}`);

      const resolvedName = userName || userEmail?.split('@')[0] || 'User';
      const baseActivityData = {
        companyId,
        userId,
        userName: resolvedName,
        userEmail: userEmail || '',
        role: userRole,
        platform: 'mobile',
      };

      try {
        await Promise.all([
          setDoc(sessionDocRef, {
            ...baseActivityData,
            status: 'active',
            startedAt: serverTimestamp(),
            lastSeenAt: serverTimestamp(),
            endedAt: null,
            durationSeconds: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
          setDoc(dailySummaryRef, {
            ...baseActivityData,
            dateKey,
            totalSeconds: increment(0),
            sessionCount: increment(1),
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }, { merge: true }),
        ]);

        sessionRef.current = sessionDocRef;
        sessionOwnerRef.current = { companyId, userId };
        lastFlushMsRef.current = Date.now();
        sessionDurationSecondsRef.current = 0;

        if (cancelled || !appIsActiveRef.current) {
          await endCurrentSession();
          return;
        }

        clearHeartbeat();
        heartbeatRef.current = setInterval(() => {
          void flushSession(false);
        }, HEARTBEAT_MS);
      } catch (error) {
        console.log('Activity tracking start failed:', error);
      }
    };

    appIsActiveRef.current = AppState.currentState === 'active';
    if (AppState.currentState === 'active') {
      void startSession();
    }

    const handleAppStateChange = (nextState: AppStateStatus) => {
      appIsActiveRef.current = nextState === 'active';

      if (nextState === 'active') {
        void startSession();
        return;
      }

      if (nextState === 'background' || nextState === 'inactive') {
        void endCurrentSession();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      cancelled = true;
      subscription.remove();
      void endCurrentSession();
    };
  }, [canTrack, userId, companyId, clearHeartbeat, endCurrentSession, flushSession]);
};
