import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@/shared/types/user.types';

export type LoginSubmitPhase = 'idle' | 'loading' | 'checkmark' | 'message';

const MIN_SPIN_MS = 220;
const CHECKMARK_DURATION_MS = 360;
const MESSAGE_HOLD_MS = 560;

/**
 * Coordinates the multi-stage login button animation (spinner -> collapsed checkmark ->
 * congratulatory banner) and defers React auth commit until just before navigation so
 * GuestOnly routes do not unmount the login view prematurely.
 */
export function useLoginTransition(commitUser: (user: User) => void) {
  const [phase, setPhase] = useState<LoginSubmitPhase>('idle');
  const timersRef = useRef<number[]>([]);
  const startedAtRef = useRef<number>(0);
  const pendingUserRef = useRef<User | null>(null);
  const commitUserRef = useRef(commitUser);

  useEffect(() => {
    commitUserRef.current = commitUser;
  }, [commitUser]);

  const clearTimers = useCallback(() => {
    for (const timerId of timersRef.current) {
      window.clearTimeout(timerId);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (pendingUserRef.current) {
        const pending = pendingUserRef.current;
        pendingUserRef.current = null;
        commitUserRef.current(pending);
      }
    };
  }, [clearTimers]);

  const startSubmitting = useCallback(() => {
    clearTimers();
    pendingUserRef.current = null;
    startedAtRef.current = performance.now();
    setPhase('loading');
  }, [clearTimers]);

  const resetToIdle = useCallback(() => {
    clearTimers();
    pendingUserRef.current = null;
    setPhase('idle');
  }, [clearTimers]);

  const completeSuccess = useCallback(
    (user: User, onFinished: (authenticatedUser: User) => void) => {
      clearTimers();
      pendingUserRef.current = user;

      const elapsed = performance.now() - startedAtRef.current;
      const spinRemaining = Math.max(0, MIN_SPIN_MS - elapsed);

      const checkmarkTimer = window.setTimeout(() => {
        setPhase('checkmark');
      }, spinRemaining);

      const messageTimer = window.setTimeout(() => {
        setPhase('message');
      }, spinRemaining + CHECKMARK_DURATION_MS);

      const finishTimer = window.setTimeout(() => {
        const committed = pendingUserRef.current;
        pendingUserRef.current = null;
        if (committed) {
          commitUserRef.current(committed);
        }
        onFinished(user);
      }, spinRemaining + CHECKMARK_DURATION_MS + MESSAGE_HOLD_MS);

      timersRef.current = [checkmarkTimer, messageTimer, finishTimer];
    },
    [clearTimers]
  );

  return {
    phase,
    isBusy: phase !== 'idle',
    startSubmitting,
    completeSuccess,
    resetToIdle,
  };
}
