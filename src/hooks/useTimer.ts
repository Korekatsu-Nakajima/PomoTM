"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  replaceHighVolumeSupplyInterval,
  shouldUseHighVolumeTomatoSupply,
} from "@/lib/tomatoSupply";
import { CONFIG, type TimerMode } from "@/lib/config";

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
  const [mode, setMode] = useState<TimerMode>("focus");
  const [remaining, setRemaining] = useState(CONFIG.durations.focus);
  const [running, setRunning] = useState(false);
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [autoLoopEnabled, setAutoLoopEnabled] = useState(false);
  const deadline = useRef(0), timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const remainingRef = useRef(CONFIG.durations.focus);
  const focusSessionStartedRef = useRef(false), focusSessionEligibleRef = useRef(true);
  const focusDrop = useRef<ReturnType<typeof setTimeout> | null>(null), debugDrop = useRef<ReturnType<typeof setInterval> | null>(null);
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
    if (focusDrop.current) clearTimeout(focusDrop.current);
    if (debugDrop.current) clearInterval(debugDrop.current);
    focusDrop.current = null; debugDrop.current = null;
  }, []);
  const scheduleFocus = useCallback(function schedule() {
    if (suspendedRef.current || !runningRef.current || modeRef.current !== "focus") return;
    const { min, max } = CONFIG.focusDropDelay;
    focusDrop.current = setTimeout(() => {
      focusDrop.current = null;
      if (suspendedRef.current || !runningRef.current || modeRef.current !== "focus") return;
      tomatoRef.current(); schedule();
    }, min + Math.random() * (max - min));
  }, []);
  const syncHighVolumeSupply = useCallback(() => {
    const enabled = !suspendedRef.current
      && runningRef.current
      && modeRef.current === "focus"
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
          || modeRef.current !== "focus"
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
    if (modeRef.current === "focus" && !focusSessionStartedRef.current) {
      focusSessionStartedRef.current = true;
      focusSessionEligibleRef.current = remainingRef.current === CONFIG.durations.focus;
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
        const qualifiesForStudyProgress = completed === "focus"
          && focusSessionStartedRef.current
          && focusSessionEligibleRef.current;
        stopDrops();
        sessionCompleteRef.current?.(completed, shouldAutoContinue, qualifiesForStudyProgress);
        if (completed === "focus") {
          tomatoRef.current();
          focusSessionStartedRef.current = false;
          focusSessionEligibleRef.current = true;
          remainingRef.current = CONFIG.durations.break;
          modeRef.current = "break"; setMode("break"); setRemaining(CONFIG.durations.break);
          deadline.current = Date.now() + CONFIG.durations.break * 1000;
          runningRef.current = true; setRunning(true);
        } else {
          remainingRef.current = CONFIG.durations.focus;
          modeRef.current = "focus"; setMode("focus"); setRemaining(CONFIG.durations.focus);
          if (shouldAutoContinue) {
            focusSessionStartedRef.current = true;
            focusSessionEligibleRef.current = true;
            deadline.current = Date.now() + CONFIG.durations.focus * 1000;
            runningRef.current = true; setRunning(true);
            scheduleFocus();
            syncHighVolumeSupply();
          } else {
            runningRef.current = false; setRunning(false);
            if (timer.current) clearInterval(timer.current); timer.current = null;
          }
        }
      }
    }, 250);
    scheduleFocus();
    syncHighVolumeSupply();
  }, [scheduleFocus, stopDrops, syncHighVolumeSupply]);
  const selectMode = useCallback((next: TimerMode) => {
    pause();
    focusSessionStartedRef.current = false;
    focusSessionEligibleRef.current = true;
    remainingRef.current = CONFIG.durations[next];
    modeRef.current = next; setMode(next); setRemaining(CONFIG.durations[next]);
  }, [pause]);
  const reset = useCallback(() => {
    pause();
    focusSessionStartedRef.current = false;
    focusSessionEligibleRef.current = true;
    remainingRef.current = CONFIG.durations[modeRef.current];
    setRemaining(CONFIG.durations[modeRef.current]);
  }, [pause]);
  const setRemainingSeconds = useCallback((seconds: number) => {
    const next = Math.max(0, Math.floor(seconds));
    if (modeRef.current === "focus" && next !== CONFIG.durations.focus) {
      focusSessionEligibleRef.current = false;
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
    mode, remaining, running, debugEnabled, autoLoopEnabled,
    start, pause, reset, setRemainingSeconds, selectMode, toggleDebug, toggleAutoLoop,
  };
}
