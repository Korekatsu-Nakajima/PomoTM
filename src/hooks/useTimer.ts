"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  replaceHighVolumeSupplyInterval,
  shouldUseHighVolumeTomatoSupply,
} from "@/lib/tomatoSupply";
import { CONFIG, type TimerMode } from "@/lib/config";
import {
  qualifiesForStudyProgressDuration,
  type TimerDurations,
} from "@/lib/timerPresets";
import { isTimerControlState, type TimerControlState } from "@/lib/tabControlTransfer";

type SessionCompleteHandler = (
  completedMode: TimerMode,
  shouldAutoContinue: boolean,
  qualifiesForStudyProgress: boolean,
) => void;

const highVolumeSupplyScheduler = {
  set: (callback: () => void, intervalMs: number) => setInterval(callback, intervalMs),
  clear: (handle: ReturnType<typeof setInterval>) => clearInterval(handle),
};

export function useTimer(
  onTomato: () => void,
  onSessionComplete?: SessionCompleteHandler,
  isDebugMode = false,
  canUseAutoSwitch = true,
  suspended = false,
  authorizedBoostEnabled = false,
) {
  const [mode, setMode] = useState<TimerMode>("Pomo");
  const [remaining, setRemaining] = useState(CONFIG.durations.Pomo);
  const [running, setRunning] = useState(false);
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [autoLoopEnabled, setAutoLoopEnabled] = useState(false);
  const [durations, setDurations] = useState<TimerDurations>({ ...CONFIG.durations });
  const deadline = useRef(0), timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationsRef = useRef<TimerDurations>({ ...CONFIG.durations });
  const remainingRef = useRef(CONFIG.durations.Pomo);
  const PomoSessionStartedRef = useRef(false), PomoSessionEligibleRef = useRef(true);
  const PomoDrop = useRef<ReturnType<typeof setTimeout> | null>(null), debugDrop = useRef<ReturnType<typeof setInterval> | null>(null);
  const modeRef = useRef<TimerMode>(mode), runningRef = useRef(false), debugRef = useRef(false);
  const isDebugModeRef = useRef(isDebugMode), authorizedBoostRef = useRef(authorizedBoostEnabled);
  const autoLoopRef = useRef(false), canUseAutoSwitchRef = useRef(canUseAutoSwitch), tomatoRef = useRef(onTomato);
  const sessionCompleteRef = useRef(onSessionComplete);
  const suspendedRef = useRef(suspended), resumeAfterSuspensionRef = useRef(false);
  suspendedRef.current = suspended;
  useEffect(() => { tomatoRef.current = onTomato; }, [onTomato]);
  useEffect(() => { sessionCompleteRef.current = onSessionComplete; }, [onSessionComplete]);
  useEffect(() => {
    canUseAutoSwitchRef.current = canUseAutoSwitch;
    if (canUseAutoSwitch) return;
    autoLoopRef.current = false;
    setAutoLoopEnabled(false);
  }, [canUseAutoSwitch]);

  const stopDrops = useCallback(() => {
    if (PomoDrop.current) clearTimeout(PomoDrop.current);
    if (debugDrop.current) clearInterval(debugDrop.current);
    PomoDrop.current = null; debugDrop.current = null;
  }, []);
  const schedulePomo = useCallback(function schedule() {
    if (suspendedRef.current || !runningRef.current || modeRef.current !== "Pomo") return;
    const { min, max } = CONFIG.PomoDropDelay;
    PomoDrop.current = setTimeout(() => {
      PomoDrop.current = null;
      if (suspendedRef.current || !runningRef.current || modeRef.current !== "Pomo") return;
      tomatoRef.current(); schedule();
    }, min + Math.random() * (max - min));
  }, []);
  const syncHighVolumeSupply = useCallback(() => {
    const enabled = !suspendedRef.current
      && runningRef.current
      && modeRef.current === "Pomo"
      && shouldUseHighVolumeTomatoSupply(
        isDebugModeRef.current,
        debugRef.current,
        authorizedBoostRef.current,
      );
    debugDrop.current = replaceHighVolumeSupplyInterval(
      debugDrop.current,
      enabled,
      () => {
        if (suspendedRef.current
          || !runningRef.current
          || modeRef.current !== "Pomo"
          || !shouldUseHighVolumeTomatoSupply(
            isDebugModeRef.current,
            debugRef.current,
            authorizedBoostRef.current,
          )) return;
        tomatoRef.current();
      },
      highVolumeSupplyScheduler,
      CONFIG.debugDropInterval,
    );
  }, []);
  const pause = useCallback(() => {
    if (runningRef.current) {
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      remainingRef.current = next;
      setRemaining(next);
    }
    runningRef.current = false; setRunning(false);
    if (timer.current) clearInterval(timer.current); timer.current = null; stopDrops();
  }, [stopDrops]);
  const start = useCallback(() => {
    if (suspendedRef.current || runningRef.current) return;
    if (modeRef.current === "Pomo" && !PomoSessionStartedRef.current) {
      PomoSessionStartedRef.current = true;
      PomoSessionEligibleRef.current = remainingRef.current === durationsRef.current.Pomo
        && qualifiesForStudyProgressDuration(durationsRef.current.Pomo);
    }
    runningRef.current = true; setRunning(true);
    setRemaining((value) => { deadline.current = Date.now() + value * 1000; return value; });
    timer.current = setInterval(() => {
      if (suspendedRef.current) return;
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      remainingRef.current = next;
      setRemaining(next);
      if (!next) {
        const completed = modeRef.current;
        const shouldAutoContinue = autoLoopRef.current && canUseAutoSwitchRef.current;
        const qualifiesForStudyProgress = completed === "Pomo"
          && PomoSessionStartedRef.current
          && PomoSessionEligibleRef.current;
        stopDrops();
        sessionCompleteRef.current?.(completed, shouldAutoContinue, qualifiesForStudyProgress);
        if (completed === "Pomo") {
          tomatoRef.current();
          PomoSessionStartedRef.current = false;
          PomoSessionEligibleRef.current = true;
          remainingRef.current = durationsRef.current.break;
          modeRef.current = "break"; setMode("break"); setRemaining(durationsRef.current.break);
          deadline.current = Date.now() + durationsRef.current.break * 1000;
          runningRef.current = true; setRunning(true);
        } else {
          remainingRef.current = durationsRef.current.Pomo;
          modeRef.current = "Pomo"; setMode("Pomo"); setRemaining(durationsRef.current.Pomo);
          if (shouldAutoContinue) {
            PomoSessionStartedRef.current = true;
            PomoSessionEligibleRef.current = qualifiesForStudyProgressDuration(durationsRef.current.Pomo);
            deadline.current = Date.now() + durationsRef.current.Pomo * 1000;
            runningRef.current = true; setRunning(true);
            schedulePomo();
            syncHighVolumeSupply();
          } else {
            runningRef.current = false; setRunning(false);
            if (timer.current) clearInterval(timer.current); timer.current = null;
          }
        }
      }
    }, 250);
    schedulePomo();
    syncHighVolumeSupply();
  }, [schedulePomo, stopDrops, syncHighVolumeSupply]);
  const selectMode = useCallback((next: TimerMode) => {
    pause();
    PomoSessionStartedRef.current = false;
    PomoSessionEligibleRef.current = true;
    remainingRef.current = durationsRef.current[next];
    modeRef.current = next; setMode(next); setRemaining(durationsRef.current[next]);
  }, [pause]);
  const reset = useCallback(() => {
    pause();
    PomoSessionStartedRef.current = false;
    PomoSessionEligibleRef.current = true;
    remainingRef.current = durationsRef.current[modeRef.current];
    setRemaining(durationsRef.current[modeRef.current]);
  }, [pause]);
  const setRemainingSeconds = useCallback((seconds: number) => {
    const next = Math.max(0, Math.floor(seconds));
    if (modeRef.current === "Pomo" && (
      next !== durationsRef.current.Pomo
      || !qualifiesForStudyProgressDuration(durationsRef.current.Pomo)
    )) {
      PomoSessionEligibleRef.current = false;
    }
    remainingRef.current = next;
    setRemaining(next);
    if (runningRef.current) deadline.current = Date.now() + next * 1_000;
  }, []);
  const toggleDebug = useCallback(() => {
    if (!isDebugModeRef.current) {
      debugRef.current = false;
      setDebugEnabled(false);
      syncHighVolumeSupply();
      return;
    }
    const enabled = !debugRef.current; debugRef.current = enabled; setDebugEnabled(enabled);
    syncHighVolumeSupply();
  }, [syncHighVolumeSupply]);
  const toggleAutoLoop = useCallback(() => {
    if (!canUseAutoSwitchRef.current) return;
    autoLoopRef.current = !autoLoopRef.current;
    setAutoLoopEnabled(autoLoopRef.current);
  }, []);
  const applyDurations = useCallback((next: TimerDurations): boolean => {
    if (runningRef.current || modeRef.current !== "Pomo") return false;
    durationsRef.current = { ...next };
    setDurations({ ...next });
    PomoSessionStartedRef.current = false;
    PomoSessionEligibleRef.current = qualifiesForStudyProgressDuration(next.Pomo);
    remainingRef.current = next.Pomo;
    setRemaining(next.Pomo);
    return true;
  }, []);
  const setDurationsForFuture = useCallback((next: TimerDurations) => {
    durationsRef.current = { ...next };
    setDurations({ ...next });
  }, []);
  const captureControlState = useCallback((): TimerControlState => {
    const shouldResume = runningRef.current || resumeAfterSuspensionRef.current;
    pause();
    return {
      version: 1,
      mode: modeRef.current,
      remaining: remainingRef.current,
      running: shouldResume,
      durations: { ...durationsRef.current },
      autoLoopEnabled: autoLoopRef.current,
      PomoSessionStarted: PomoSessionStartedRef.current,
      PomoSessionEligible: PomoSessionEligibleRef.current,
    };
  }, [pause]);
  const restoreControlState = useCallback((state: TimerControlState): boolean => {
    if (!isTimerControlState(state)) return false;
    pause();
    durationsRef.current = { ...state.durations };
    setDurations({ ...state.durations });
    modeRef.current = state.mode;
    setMode(state.mode);
    remainingRef.current = state.remaining;
    setRemaining(state.remaining);
    PomoSessionStartedRef.current = state.PomoSessionStarted;
    PomoSessionEligibleRef.current = state.PomoSessionEligible;
    const nextAutoLoop = state.autoLoopEnabled && canUseAutoSwitchRef.current;
    autoLoopRef.current = nextAutoLoop;
    setAutoLoopEnabled(nextAutoLoop);
    resumeAfterSuspensionRef.current = state.running;
    if (!suspendedRef.current && state.running) {
      resumeAfterSuspensionRef.current = false;
      queueMicrotask(start);
    }
    return true;
  }, [pause, start]);
  const abandonTransferredControl = useCallback(() => {
    resumeAfterSuspensionRef.current = false;
    pause();
  }, [pause]);
  useEffect(() => {
    isDebugModeRef.current = isDebugMode;
    if (!isDebugMode) {
      debugRef.current = false;
      setDebugEnabled(false);
    }
    syncHighVolumeSupply();
  }, [isDebugMode, syncHighVolumeSupply]);
  useEffect(() => {
    authorizedBoostRef.current = authorizedBoostEnabled;
    syncHighVolumeSupply();
  }, [authorizedBoostEnabled, syncHighVolumeSupply]);
  useEffect(() => {
    if (suspended) {
      resumeAfterSuspensionRef.current = runningRef.current;
      pause();
      return;
    }
    if (!resumeAfterSuspensionRef.current) return;
    resumeAfterSuspensionRef.current = false;
    start();
  }, [pause, start, suspended]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); stopDrops(); }, [stopDrops]);
  return {
    mode, remaining, running, debugEnabled, autoLoopEnabled, durations,
    start, pause, reset, setRemainingSeconds, selectMode, toggleDebug, toggleAutoLoop,
    applyDurations, setDurationsForFuture, captureControlState, restoreControlState,
    abandonTransferredControl,
  };
}
