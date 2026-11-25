"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import type { User } from "firebase/auth";
import { Cat, Coffee, Disc3, FastForward, Flame, Gem, Pause, Pencil, Play, Repeat, RotateCcw, Settings, Sparkles, Store, Timer as TimerIcon, X, Zap } from "lucide-react";
import { PhysicsCanvas, type PhysicsCanvasHandle } from "@/components/PhysicsCanvas";
import { AuthModal } from "@/components/AuthModal";
import { GameDataConflictModal } from "@/components/GameDataConflictModal";
import { GameDataBackupNotice } from "@/components/GameDataBackupNotice";
import { GameDataAltitudeRecoveryModal } from "@/components/GameDataAltitudeRecoveryModal";
import { MultiTabControlDialog } from "@/components/MultiTabControlDialog";
import { RewardModal } from "@/components/RewardModal";
import { SettingsModal } from "@/components/SettingsModal";
import { ShopModal } from "@/components/ShopModal";
import { TimerModeSwitchDialog } from "@/components/TimerModeSwitchDialog";
import { TimerPresetModal } from "@/components/TimerPresetModal";
import { useStudyRuntime } from "@/components/StudyRuntime";
import { useDebugMode } from "@/hooks/useDebugMode";
import { useTimer } from "@/hooks/useTimer";
import { saveLocalStorage, useGameStorage } from "@/hooks/useGameStorage";
import { CONFIG, type TomatoCounts, type TimerMode } from "@/lib/config";
import { canUseBoostMode as hasBoostModeAccess } from "@/lib/boostMode";
import { auth } from "@/lib/firebase";
import { fetchPremiumStatus } from "@/lib/premium";
import { getAltitudeCheckpointProgress } from "@/lib/altitudeCheckpoint";
import { isSafeAltitude, isSafeAltitudeTransition } from "@/lib/altitudeSafety";
import { canUseTimerPreset, getTimerPreset, type TimerPresetId } from "@/lib/timerPresets";
import {
  getTimerModeSwitchAction,
  shouldApplyConfirmedTimerModeSwitch,
} from "@/lib/timerModeSwitch";
import { LANGUAGE_CHANGE_EVENT } from "@/hooks/useStoredLanguage";
import type { ActiveBuffs, BuffKey, BuffRemaining, ItemCounts, UnlockedItems } from "@/types/game";
import { isLanguage, LANGUAGE_STORAGE_KEY, translations, type Language } from "@/utils/translations";
import {
  BUFF_DURATION_SECONDS,
  BONUS_BREAK_GOLDEN_CHANCE,
  INITIAL_BUFF_REMAINING,
  INITIAL_BUFFS,
  INITIAL_UNLOCKED_ITEMS,
  SUPPLY_GOLDEN_CHANCE,
} from "@/constants/assets";

const button = "inline-flex shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-2 text-xs font-bold transition hover:-translate-y-0.5 disabled:cursor-default disabled:opacity-40 disabled:hover:translate-y-0 sm:gap-1.5 sm:px-3 sm:text-sm";
const quiet = `${button} bg-zinc-800 text-zinc-100 ring-1 ring-inset ring-zinc-700 hover:bg-zinc-700`;
const INITIAL_ITEM_COUNTS: ItemCounts = { doubleDrop: 0, balloonBoost: 0, goldBoost: 0 };
const SOUND_ENABLED_STORAGE_KEY = "pomotm_sound_enabled";
const IS_DEVELOPMENT = process.env.NODE_ENV === "development";
type DevPremiumState = "standard" | "premium";

type PremiumFeatureNoticeProps = {
  description: string;
  descriptionId: string;
  isBreak: boolean;
  language: Language;
  onClose: () => void;
  titleId: string;
};

function PremiumFeatureNotice({
  description,
  descriptionId,
  isBreak,
  language,
  onClose,
  titleId,
}: PremiumFeatureNoticeProps) {
  const { close, premiumFeatureTitle } = translations[language].header;

  return (
    <div
      className="absolute inset-0 z-[45]"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className={`absolute left-4 right-4 top-[4.75rem] mx-auto max-w-xs rounded-2xl border p-4 shadow-2xl backdrop-blur-md ${isBreak ? "border-emerald-300 bg-white/95 text-neutral-950" : "border-neutral-700 bg-neutral-900/95 text-white"}`}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className={`grid size-9 shrink-0 place-items-center rounded-full border ${isBreak ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"}`}>
            <Gem size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-sm font-black">
              {premiumFeatureTitle}
            </h2>
            <p id={descriptionId} className={`mt-1 text-xs leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>
              {description}
            </p>
          </div>
          <button
            type="button"
            className={`grid size-8 shrink-0 place-items-center rounded-full transition ${isBreak ? "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900" : "text-neutral-400 hover:bg-neutral-800 hover:text-white"}`}
            aria-label={close}
            title={close}
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}

function detectBrowserLanguage(): Language {
  if (typeof navigator === "undefined") return "ja";

  try {
    const browserLanguages = Array.isArray(navigator.languages) ? navigator.languages : [];
    const candidates = [...browserLanguages, navigator.language].filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
    if (candidates.length === 0) return "ja";

    const supportedLanguage = candidates.find((value) => {
      const primaryLanguage = value.toLowerCase().split("-")[0];
      return primaryLanguage === "ja" || primaryLanguage === "en";
    });
    if (!supportedLanguage) return "en";

    return supportedLanguage.toLowerCase().split("-")[0] === "ja" ? "ja" : "en";
  } catch {
    return "ja";
  }
}

function isVerifiedPremiumUser(user: User | null): user is User {
  if (!user) return false;
  const usesPasswordProvider = user.providerData.some(
    (provider) => provider.providerId === "password",
  );
  return !usesPasswordProvider || user.emailVerified;
}

export default function Home() {
  const isDebugMode = useDebugMode();
  const {
    authResolved: premiumAuthResolved,
    authUser: premiumAuthUser,
    studyActive,
    studyProgress,
  } = useStudyRuntime();
  const physics = useRef<PhysicsCanvasHandle>(null);
  const [counts, setCounts] = useState<TomatoCounts>({ normal: 0, gold: 0 });
  const [goldenTomatoes, setGoldenTomatoes] = useState(0);
  const [activeBuffs, setActiveBuffs] = useState<ActiveBuffs>(INITIAL_BUFFS);
  const [buffRemaining, setBuffRemaining] = useState<BuffRemaining>(INITIAL_BUFF_REMAINING);
  const [itemCounts, setItemCounts] = useState<ItemCounts>(INITIAL_ITEM_COUNTS);
  const [unlockedItems, setUnlockedItems] = useState<UnlockedItems>(INITIAL_UNLOCKED_ITEMS);
  const [shopOpen, setShopOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [autoSwitchPremiumInfoOpen, setAutoSwitchPremiumInfoOpen] = useState(false);
  const [boostPremiumInfoOpen, setBoostPremiumInfoOpen] = useState(false);
  const [boostModeEnabled, setBoostModeEnabled] = useState(false);
  const [timerPresetOpen, setTimerPresetOpen] = useState(false);
  const [pendingTimerMode, setPendingTimerMode] = useState<TimerMode | null>(null);
  const [selectedTimerPreset, setSelectedTimerPreset] = useState<TimerPresetId>("classic");
  const [language, setLanguage] = useState<Language>("ja");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [altitude, setAltitude] = useState(0);
  const [maxAltitude, setMaxAltitude] = useState(0);
  const [totalGoldTomatoes, setTotalGoldTomatoes] = useState(0);
  const [debugUfoMode, setDebugUfoMode] = useState(false);
  const [debugCatMode, setDebugCatMode] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [rewardWatching, setRewardWatching] = useState(false);
  const [rewardSeconds, setRewardSeconds] = useState(5);
  const [itemRewardOpen, setItemRewardOpen] = useState(false);
  const [pendingItemReward, setPendingItemReward] = useState<BuffKey | null>(null);
  const [isBonusBreakMode, setIsBonusBreakMode] = useState(false);
  const [verifiedPremiumAccess, setVerifiedPremiumAccess] = useState(false);
  const [devPremiumState, setDevPremiumState] = useState<DevPremiumState>("standard");
  const isPremium = IS_DEVELOPMENT
    ? devPremiumState === "premium"
    : verifiedPremiumAccess;
  const canUseAutoSwitch = isPremium;
  const timerModeRef = useRef<TimerMode>("Pomo");
  const timerStartRef = useRef<() => void>(() => undefined);
  const pendingTimerModeRef = useRef<TimerMode | null>(null);
  const gameMutationAllowedRef = useRef(false);
  const acceptedAltitudeRef = useRef(0);
  const seededAltitudeSessionRef = useRef(-1);
  const pendingItemRewardRef = useRef<BuffKey | null>(null);
  const itemRewardGrantedRef = useRef(false);
  const controlTransferProcessingRef = useRef(false);
  const initialPremiumStatusRequestRef = useRef<{
    userId: string;
    request: ReturnType<typeof fetchPremiumStatus>;
  } | null>(null);
  const checkoutPremiumRefreshKeyRef = useRef<string | null>(null);
  const t = translations[language];
  const handlePremiumStatusChange = useCallback((nextIsPremium: boolean) => {
    setVerifiedPremiumAccess(nextIsPremium);
  }, []);
  const resetOwnerRuntimeState = useCallback(() => {
    acceptedAltitudeRef.current = 0;
    seededAltitudeSessionRef.current = -1;
    setAltitude(0);
  }, []);
  const gameDataSync = useGameStorage({
    authUser: isVerifiedPremiumUser(premiumAuthUser) ? premiumAuthUser : null,
    authResolved: premiumAuthResolved,
    counts,
    setCounts,
    goldenTomatoes,
    setGoldenTomatoes,
    activeBuffs,
    setActiveBuffs,
    buffRemaining,
    setBuffRemaining,
    itemCounts,
    setItemCounts,
    unlockedItems,
    setUnlockedItems,
    hydrated,
    setHydrated,
    maxAltitude,
    setMaxAltitude,
    totalGoldTomatoes,
    setTotalGoldTomatoes,
    onOwnerSessionChange: resetOwnerRuntimeState,
  });
  const canMutateGameData = gameDataSync.readyForGameMutations;
  const canUseBoostMode = hasBoostModeAccess(isPremium, canMutateGameData);
  const authorizedBoostEnabled = canUseBoostMode && boostModeEnabled;
  useEffect(() => {
    gameMutationAllowedRef.current = canMutateGameData;
  }, [canMutateGameData]);
  useEffect(() => {
    if (!canMutateGameData
      || seededAltitudeSessionRef.current === gameDataSync.sessionGeneration
      || !isSafeAltitude(maxAltitude)) return;
    seededAltitudeSessionRef.current = gameDataSync.sessionGeneration;
    acceptedAltitudeRef.current = maxAltitude;
    setAltitude(maxAltitude);
  }, [canMutateGameData, gameDataSync.sessionGeneration, maxAltitude]);
  useEffect(() => {
    let nextLanguage = detectBrowserLanguage();
    try {
      const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isLanguage(savedLanguage)) nextLanguage = savedLanguage;
    } catch {
      // localStorageが利用できない場合もブラウザ言語の判定を続行する。
    }
    const timeout = window.setTimeout(() => setLanguage(nextLanguage), 0);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    let nextSoundEnabled = true;
    try {
      const savedSoundEnabled = window.localStorage.getItem(SOUND_ENABLED_STORAGE_KEY);
      if (savedSoundEnabled === "true") nextSoundEnabled = true;
      else if (savedSoundEnabled === "false") nextSoundEnabled = false;
      else if (savedSoundEnabled !== null) window.localStorage.removeItem(SOUND_ENABLED_STORAGE_KEY);
    } catch {
      // localStorageが利用できない環境では既定のONを維持する。
    }
    const timeout = window.setTimeout(() => setSoundEnabled(nextSoundEnabled), 0);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    const timeout = window.setTimeout(() => setVerifiedPremiumAccess(false), 0);
    return () => window.clearTimeout(timeout);
  }, [premiumAuthUser]);
  useEffect(() => {
    if (!premiumAuthResolved) return;
    if (!isVerifiedPremiumUser(premiumAuthUser)) {
      initialPremiumStatusRequestRef.current = null;
      return;
    }
    const checkoutResult = new URLSearchParams(window.location.search).get("checkout");
    if (checkoutResult === "success") {
      return;
    }

    const currentUser = premiumAuthUser;
    let requestEntry = initialPremiumStatusRequestRef.current;
    if (!requestEntry || requestEntry.userId !== currentUser.uid) {
      requestEntry = {
        userId: currentUser.uid,
        request: fetchPremiumStatus(currentUser),
      };
      initialPremiumStatusRequestRef.current = requestEntry;
    }

    let active = true;
    void requestEntry.request
      .then((status) => {
        if (active && auth?.currentUser?.uid === currentUser.uid) {
          setVerifiedPremiumAccess(status.isPremium);
        }
      })
      .catch(() => {
        if (active && auth?.currentUser?.uid === currentUser.uid) {
          setVerifiedPremiumAccess(false);
        }
      });
    return () => { active = false; };
  }, [premiumAuthResolved, premiumAuthUser]);
  useEffect(() => {
    if (!isVerifiedPremiumUser(premiumAuthUser)) return;
    const checkoutResult = new URLSearchParams(window.location.search).get("checkout");
    if (checkoutResult !== "success") return;

    const refreshKey = `${premiumAuthUser.uid}:${window.location.href}`;
    if (checkoutPremiumRefreshKeyRef.current === refreshKey) return;
    checkoutPremiumRefreshKeyRef.current = refreshKey;

    const isCurrentRefresh = () => checkoutPremiumRefreshKeyRef.current === refreshKey
      && auth?.currentUser?.uid === premiumAuthUser.uid;
    const refreshAfterCheckout = async () => {
      let completed = false;
      try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          if (!isCurrentRefresh()) return;
          try {
            const status = await fetchPremiumStatus(premiumAuthUser);
            if (!isCurrentRefresh()) return;
            setVerifiedPremiumAccess(status.isPremium);
            if (status.isPremium) {
              completed = true;
              break;
            }
          } catch {
            if (!isCurrentRefresh()) return;
            setVerifiedPremiumAccess(false);
          }
          if (attempt === 4) {
            completed = true;
            break;
          }
          await new Promise((resolve) => window.setTimeout(resolve, 2_000));
        }
      } finally {
        if (completed && isCurrentRefresh()) {
          const url = new URL(window.location.href);
          url.searchParams.delete("checkout");
          window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
        } else if (checkoutPremiumRefreshKeyRef.current === refreshKey) {
          checkoutPremiumRefreshKeyRef.current = null;
        }
      }
    };

    void refreshAfterCheckout();
  }, [premiumAuthUser]);
  const changeLanguage = useCallback((nextLanguage: Language) => {
    setLanguage(nextLanguage);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    } catch {
      // 保存できない環境でも、そのセッション中の表示切り替えは維持する。
    }
    window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
  }, []);
  const changeSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabled(enabled);
    try {
      window.localStorage.setItem(SOUND_ENABLED_STORAGE_KEY, String(enabled));
    } catch {
      // 保存できない環境でも、そのセッション中の音量設定は維持する。
    }
  }, []);
  const awardTomato = useCallback(() => {
    if (!gameMutationAllowedRef.current) return;
    if (document.hidden || studyActive) return;
    if (isDebugMode && debugUfoMode) return;
    const baseGoldenChance = isBonusBreakMode ? BONUS_BREAK_GOLDEN_CHANCE : SUPPLY_GOLDEN_CHANCE;
    const goldenChance = activeBuffs.goldBoost ? baseGoldenChance * 2 : baseGoldenChance;
    const golden = Math.random() < goldenChance;
    setCounts((current) => {
      const key = golden ? "gold" : "normal";
      const next = { ...current, [key]: current[key] + 1 };
      saveLocalStorage(CONFIG.storageKey, next);
      return next;
    });
    physics.current?.drop(golden);
  }, [activeBuffs.goldBoost, debugUfoMode, isBonusBreakMode, isDebugMode, studyActive]);
  const recordBonusTomato = useCallback((golden: boolean) => {
    if (!gameMutationAllowedRef.current) return;
    setCounts((current) => {
      const key = golden ? "gold" : "normal";
      const next = { ...current, [key]: current[key] + 1 };
      saveLocalStorage(CONFIG.storageKey, next);
      return next;
    });
  }, []);
  const recordGoldenTomatoDrop = useCallback(() => {
    if (!gameMutationAllowedRef.current) return;
    setGoldenTomatoes((current) => current + 1);
    setTotalGoldTomatoes((current) => current + 1);
  }, []);
  const recordAltitude = useCallback((nextAltitude: number) => {
    if (!gameMutationAllowedRef.current) return;
    const previousAltitude = acceptedAltitudeRef.current;
    if (!isSafeAltitude(nextAltitude)
      || !isSafeAltitudeTransition(previousAltitude, nextAltitude)) {
      if (IS_DEVELOPMENT) {
        console.warn("[AltitudeSafety] Rejected an unsafe runtime altitude update.", {
          previousAltitude,
          nextAltitude,
        });
      }
      return;
    }
    acceptedAltitudeRef.current = nextAltitude;
    setAltitude(nextAltitude);
    setMaxAltitude((current) => Math.max(current, nextAltitude));
  }, []);
  const useBuffItem = (key: BuffKey) => {
    if (!gameMutationAllowedRef.current) return;
    if (activeBuffs[key] || itemCounts[key] < 1) return;
    setItemCounts((current) => ({ ...current, [key]: Math.max(0, current[key] - 1) }));
    setActiveBuffs((current) => ({ ...current, [key]: true }));
    setBuffRemaining((current) => ({ ...current, [key]: BUFF_DURATION_SECONDS }));
  };
  const unlockUfo = () => {
    if (!gameMutationAllowedRef.current) return;
    const cost = 100;
    if (unlockedItems.ufo || goldenTomatoes < cost) return;
    physics.current?.removeGolden(cost);
    setGoldenTomatoes((current) => current - cost);
    setUnlockedItems((current) => ({ ...current, ufo: true }));
    setCounts((current) => {
      const next = { ...current, gold: Math.max(0, current.gold - cost) };
      saveLocalStorage(CONFIG.storageKey, next);
      return next;
    });
  };
  const unlockOctopus = () => {
    if (!gameMutationAllowedRef.current) return;
    const cost = 1000;
    if (unlockedItems.octopus || goldenTomatoes < cost) return;
    physics.current?.removeGolden(cost);
    setGoldenTomatoes((current) => current - cost);
    setUnlockedItems((current) => ({ ...current, octopus: true }));
    setCounts((current) => {
      const next = { ...current, gold: Math.max(0, current.gold - cost) };
      saveLocalStorage(CONFIG.storageKey, next);
      return next;
    });
  };
  const clearBonusBreakState = useCallback(() => {
    setIsBonusBreakMode(false);
    setRewardOpen(false);
    setRewardWatching(false);
    setRewardSeconds(5);
  }, []);
  const drawRandomItem = useCallback((): BuffKey => {
    const roll = Math.random();
    return roll < 0.4
      ? "doubleDrop"
      : roll < 0.8
        ? "balloonBoost"
        : "goldBoost";
  }, []);
  const openPendingItemReward = useCallback((bonusBreak: boolean, resumeTimer = true) => {
    if (!gameMutationAllowedRef.current) return;
    const reward = pendingItemRewardRef.current;
    setRewardWatching(false);
    setRewardOpen(false);
    setRewardSeconds(5);
    setIsBonusBreakMode(bonusBreak);
    if (!reward) {
      setItemRewardOpen(false);
      if (resumeTimer) timerStartRef.current();
      return;
    }
    if (!itemRewardGrantedRef.current) {
      itemRewardGrantedRef.current = true;
      setItemCounts((current) => ({ ...current, [reward]: current[reward] + 1 }));
    }
    setItemRewardOpen(true);
    if (resumeTimer) timerStartRef.current();
  }, []);
  const dismissItemReward = useCallback(() => {
    setItemRewardOpen(false);
    setPendingItemReward(null);
    pendingItemRewardRef.current = null;
    itemRewardGrantedRef.current = false;
  }, []);
  const handleSessionComplete = useCallback((
    completedMode: TimerMode,
    shouldAutoContinue: boolean,
    qualifiesForStudyProgress: boolean,
  ) => {
    if (completedMode === "break") {
      clearBonusBreakState();
      return;
    }
    if (qualifiesForStudyProgress) studyProgress.recordPomoCompletion();
    const reward = drawRandomItem();
    pendingItemRewardRef.current = reward;
    itemRewardGrantedRef.current = false;
    setPendingItemReward(reward);
    setItemRewardOpen(false);
    clearBonusBreakState();
    if (isPremium) {
      openPendingItemReward(true, false);
    } else if (shouldAutoContinue) {
      openPendingItemReward(false, false);
    } else {
      setRewardOpen(true);
    }
  }, [clearBonusBreakState, drawRandomItem, isPremium, openPendingItemReward, studyProgress.recordPomoCompletion]);
  const timer = useTimer(
    awardTomato,
    handleSessionComplete,
    isDebugMode,
    canUseAutoSwitch,
    !canMutateGameData,
    authorizedBoostEnabled,
  );
  useEffect(() => {
    if (!gameDataSync.controlTransfer.incomingReady || controlTransferProcessingRef.current) return;
    const unsafe = studyActive
      || rewardOpen
      || rewardWatching
      || itemRewardOpen
      || isBonusBreakMode
      || pendingTimerMode !== null
      || gameDataSync.conflict
      || gameDataSync.resolvingConflict
      || gameDataSync.altitudeRecovery.exists;
    if (unsafe) {
      gameDataSync.controlTransfer.rejectIncoming();
      return;
    }

    controlTransferProcessingRef.current = true;
    const timerState = timer.captureControlState();
    void gameDataSync.controlTransfer.completeIncoming(timerState, boostModeEnabled && isPremium)
      .then((completed) => {
        if (completed) {
          timer.abandonTransferredControl();
          setBoostModeEnabled(false);
          return;
        }
        controlTransferProcessingRef.current = false;
      }, () => {
        controlTransferProcessingRef.current = false;
      });
  }, [
    boostModeEnabled,
    gameDataSync.altitudeRecovery.exists,
    gameDataSync.conflict,
    gameDataSync.controlTransfer,
    gameDataSync.resolvingConflict,
    isBonusBreakMode,
    isPremium,
    itemRewardOpen,
    pendingTimerMode,
    rewardOpen,
    rewardWatching,
    studyActive,
    timer,
  ]);
  useEffect(() => {
    if (!gameDataSync.controlTransfer.incomingReady) {
      controlTransferProcessingRef.current = false;
    }
  }, [gameDataSync.controlTransfer.incomingReady]);
  useEffect(() => {
    if (!gameDataSync.controlTransfer.receivedAvailable || !canMutateGameData) return;
    const received = gameDataSync.controlTransfer.takeReceived();
    if (!received) return;
    if (!timer.restoreControlState(received.timer)) {
      return;
    }
    queueMicrotask(() => setBoostModeEnabled(received.boostModeEnabled && isPremium));
  }, [canMutateGameData, gameDataSync.controlTransfer, isPremium, timer]);
  const applyTimerDurations = timer.applyDurations;
  const setTimerDurationsForFuture = timer.setDurationsForFuture;
  const timerMode = timer.mode;
  const timerRunning = timer.running;
  const applyTimerMode = timer.selectMode;
  const selectTimerPreset = useCallback((presetId: TimerPresetId) => {
    const preset = getTimerPreset(presetId);
    if (!canUseTimerPreset(preset, isPremium)) return;
    if (!applyTimerDurations(preset.durations)) return;
    setSelectedTimerPreset(preset.id);
    setTimerPresetOpen(false);
  }, [applyTimerDurations, isPremium]);
  useEffect(() => {
    if (isPremium || selectedTimerPreset === "classic") return;
    const timeout = window.setTimeout(() => {
      const classic = getTimerPreset("classic");
      if (!timerRunning && timerMode === "Pomo") applyTimerDurations(classic.durations);
      else setTimerDurationsForFuture(classic.durations);
      setSelectedTimerPreset("classic");
      setTimerPresetOpen(false);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [applyTimerDurations, isPremium, selectedTimerPreset, setTimerDurationsForFuture, timerMode, timerRunning]);
  useEffect(() => {
    timerStartRef.current = () => {
      if (gameMutationAllowedRef.current) timer.start();
    };
  }, [timer.start]);
  useEffect(() => {
    if (!canMutateGameData || !isPremium || !rewardOpen) return;
    openPendingItemReward(true);
  }, [canMutateGameData, isPremium, openPendingItemReward, rewardOpen]);
  const pauseTomatoCycle = useCallback(() => {
    timer.pause();
  }, [timer.pause]);
  const resumeTomatoCycle = useCallback(() => {
    if (!gameMutationAllowedRef.current) return;
    timer.start();
  }, [timer.start]);
  useEffect(() => {
    const handleSpaceToggle = (event: KeyboardEvent) => {
      if (studyActive || pendingTimerMode !== null || !canMutateGameData || event.code !== "Space" || event.repeat || rewardOpen || rewardWatching) return;
      const target = event.target;
      if (target instanceof HTMLElement
        && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName))) return;
      event.preventDefault();
      if (timer.running) pauseTomatoCycle();
      else resumeTomatoCycle();
    };
    window.addEventListener("keydown", handleSpaceToggle);
    return () => window.removeEventListener("keydown", handleSpaceToggle);
  }, [canMutateGameData, pauseTomatoCycle, pendingTimerMode, resumeTomatoCycle, rewardOpen, rewardWatching, studyActive, timer.running]);
  const confirmBreakReset = () => timer.mode !== "break" || window.confirm(
    language === "ja"
      ? "現在の休憩時間（ボーナス）がリセットされますが、よろしいですか？"
      : "Your current break time (including any bonus) will be reset. Continue?",
  );
  const selectTimerMode = (mode: TimerMode) => {
    if (!gameMutationAllowedRef.current) return;
    if (pendingTimerModeRef.current !== null) return;
    const action = getTimerModeSwitchAction(timerMode, mode, timerRunning);
    if (action === "none") return;
    if (action === "confirm") {
      pendingTimerModeRef.current = mode;
      setPendingTimerMode(mode);
      return;
    }
    clearBonusBreakState();
    applyTimerMode(mode);
  };
  const cancelTimerModeSwitch = useCallback(() => {
    pendingTimerModeRef.current = null;
    setPendingTimerMode(null);
  }, []);
  const confirmTimerModeSwitch = useCallback(() => {
    const requestedMode = pendingTimerModeRef.current;
    if (requestedMode === null) return;
    pendingTimerModeRef.current = null;
    setPendingTimerMode(null);
    if (!gameMutationAllowedRef.current) return;
    if (!shouldApplyConfirmedTimerModeSwitch(timerMode, requestedMode)) return;
    clearBonusBreakState();
    applyTimerMode(requestedMode);
  }, [applyTimerMode, clearBonusBreakState, timerMode]);
  useEffect(() => {
    if (pendingTimerModeRef.current !== timerMode) return;
    cancelTimerModeSwitch();
  }, [cancelTimerModeSwitch, timerMode]);
  const resetTimer = () => {
    if (!gameMutationAllowedRef.current) return;
    if (!confirmBreakReset()) return;
    clearBonusBreakState();
    timer.reset();
  };
  useEffect(() => {
    timerModeRef.current = timer.mode;
    if (timer.mode === "break") return;
    const timeout = window.setTimeout(clearBonusBreakState, 0);
    return () => window.clearTimeout(timeout);
  }, [clearBonusBreakState, timer.mode]);
  useEffect(() => {
    if (isDebugMode) return;
    const timeout = window.setTimeout(() => {
      setDebugUfoMode(false);
      setDebugCatMode(false);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [isDebugMode]);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (isPremium) {
        setAutoSwitchPremiumInfoOpen(false);
        setBoostPremiumInfoOpen(false);
      } else {
        setBoostModeEnabled(false);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [isPremium]);
  useEffect(() => {
    if (timer.mode !== "break" || timer.remaining !== 0) return;
    const timeout = window.setTimeout(clearBonusBreakState, 0);
    return () => window.clearTimeout(timeout);
  }, [clearBonusBreakState, timer.mode, timer.remaining]);
  useEffect(() => {
    if (!rewardOpen || timer.mode !== "break" || !timer.running) return;
    timer.pause();
  }, [rewardOpen, timer.mode, timer.pause, timer.running]);
  useEffect(() => {
    if (!canMutateGameData || !rewardWatching) return;
    const rewardTimer = window.setInterval(() => {
      setRewardSeconds((current) => Math.max(0, current - 1));
    }, 1_000);
    return () => window.clearInterval(rewardTimer);
  }, [canMutateGameData, rewardWatching]);
  useEffect(() => {
    if (!canMutateGameData || !rewardWatching || rewardSeconds > 0) return;
    openPendingItemReward(true);
  }, [canMutateGameData, openPendingItemReward, rewardSeconds, rewardWatching]);
  useEffect(() => {
    if (!canMutateGameData || !isBonusBreakMode || timer.mode !== "break" || !timer.running) return;
    const bonusSupplyTimer = window.setInterval(() => {
      if (document.hidden || studyActive) return;
      const goldenChance = activeBuffs.goldBoost
        ? BONUS_BREAK_GOLDEN_CHANCE * 2
        : BONUS_BREAK_GOLDEN_CHANCE;
      const golden = Math.random() < goldenChance;
      setCounts((current) => {
        const key = golden ? "gold" : "normal";
        const next = { ...current, [key]: current[key] + 1 };
        saveLocalStorage(CONFIG.storageKey, next);
        return next;
      });
      physics.current?.drop(golden);
    }, 1_500);
    return () => window.clearInterval(bonusSupplyTimer);
  }, [activeBuffs.goldBoost, canMutateGameData, isBonusBreakMode, studyActive, timer.mode, timer.running]);
  useEffect(() => {
    if (!canMutateGameData || (timer.mode === "break" && !isBonusBreakMode)) return;
    let previousBuffTickAt = Date.now();
    const buffTimer = window.setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - previousBuffTickAt) / 1_000);
      if (elapsedSeconds < 1) return;
      previousBuffTickAt += elapsedSeconds * 1_000;
      setBuffRemaining((current) => {
        if (current.doubleDrop <= 0 && current.balloonBoost <= 0 && current.goldBoost <= 0) return current;
        const next = {
          doubleDrop: Math.max(0, current.doubleDrop - elapsedSeconds),
          balloonBoost: Math.max(0, current.balloonBoost - elapsedSeconds),
          goldBoost: Math.max(0, current.goldBoost - elapsedSeconds),
        };
        if ((current.doubleDrop > 0 && next.doubleDrop === 0)
          || (current.balloonBoost > 0 && next.balloonBoost === 0)
          || (current.goldBoost > 0 && next.goldBoost === 0)) {
          setActiveBuffs((active) => ({
            doubleDrop: next.doubleDrop > 0 ? active.doubleDrop : false,
            balloonBoost: next.balloonBoost > 0 ? active.balloonBoost : false,
            goldBoost: next.goldBoost > 0 ? active.goldBoost : false,
          }));
        }
        return next;
      });
    }, 1_000);
    return () => window.clearInterval(buffTimer);
  }, [canMutateGameData, isBonusBreakMode, timer.mode]);
  const time = `${String(Math.floor(timer.remaining / 60)).padStart(2, "0")}:${String(timer.remaining % 60).padStart(2, "0")}`;
  const isBreak = timer.mode === "break";
  const altitudeCheckpoint = getAltitudeCheckpointProgress(altitude);
  const locale = language === "ja" ? "ja-JP" : "en-US";
  useEffect(() => { document.title = `${time} · ${timer.mode === "Pomo" ? t.timer.Pomo : t.timer.break}`; }, [t.timer.break, t.timer.Pomo, time, timer.mode]);
  const quietClass = isBreak
    ? `${button} bg-white/80 text-neutral-900 ring-1 ring-inset ring-neutral-300 hover:bg-white`
    : quiet;
  const modeClass = (mode: TimerMode) => `${button} ${timer.mode === mode
    ? mode === "break" ? "bg-emerald-500 text-white" : "bg-red-500 text-neutral-950"
    : isBreak ? "bg-white/80 text-neutral-800 ring-1 ring-inset ring-neutral-300" : "bg-neutral-800 text-neutral-300 ring-1 ring-inset ring-neutral-700"}`;
  return (
    <>
      <Script
        id="pomotm-adsense"
        async
        strategy="afterInteractive"
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4715060765412439"
        crossOrigin="anonymous"
      />
      <main className={`flex h-[100dvh] w-screen max-w-full items-center justify-center overflow-hidden p-2 transition-colors duration-700 sm:p-4 ${isBreak ? "scrollbar-theme-light bg-neutral-100 text-neutral-950" : "scrollbar-theme-dark bg-neutral-950 text-white"}`}>
        <div className="flex h-full min-w-0 w-full max-w-[1380px] items-center justify-center gap-4 overflow-hidden">
          <section className={`relative isolate flex h-full min-w-0 w-full max-w-full max-h-[100dvh] sm:max-w-5xl flex-col justify-between overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-700 ${isBreak ? "border-neutral-300 bg-neutral-50 shadow-neutral-400/30" : "border-neutral-800 bg-neutral-900 shadow-black/60"}`}>
            <div className={`pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-[clamp(5rem,20vw,14rem)] font-black leading-none tracking-[-0.07em] tabular-nums transition-colors duration-700 ${isBreak ? "text-neutral-900" : "text-white/90"}`}>{time}</div>
            <div className="absolute inset-x-0 bottom-0 top-[7.75rem] min-w-0 max-w-full overflow-hidden md:top-0">
              <PhysicsCanvas
                key={gameDataSync.sessionGeneration}
                ref={physics}
                counts={counts}
                hydrated={canMutateGameData}
                onBonusTomato={recordBonusTomato}
                onGoldenTomatoDrop={recordGoldenTomatoDrop}
                activeBuffs={activeBuffs}
                isUfoUnlocked={unlockedItems.ufo}
                isOctopusUnlocked={unlockedItems.octopus}
                isDebugMode={isDebugMode}
                debugUfoMode={isDebugMode && debugUfoMode}
                debugCatMode={isDebugMode && debugCatMode}
                soundEnabled={soundEnabled}
                isBonusBreakMode={isBonusBreakMode}
                timerMode={timer.mode}
                isTimerRunning={timer.running}
                suspended={studyActive}
                initialMaxAltitude={maxAltitude}
                onAltitudeChange={recordAltitude}
              />
            </div>
            <div className="absolute inset-x-3 top-[4.6rem] z-20 flex min-w-0 items-start justify-between gap-2 sm:inset-x-6 sm:top-[5rem] sm:gap-4">
              <Link
                href="/study"
                className={`inline-flex min-w-0 shrink items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs font-black tabular-nums shadow-lg backdrop-blur transition hover:-translate-y-0.5 sm:shrink-0 sm:gap-2 sm:px-3 sm:text-sm ${isBreak ? "border-neutral-300 bg-white/80 text-neutral-800" : "border-white/15 bg-neutral-950/70 text-white/90"}`}
                aria-label={t.study.openStudyHistory}
                title={t.study.openStudyHistory}
              >
                <img src="/icons/192TMicon.png" alt="" className="size-5 shrink-0 rounded-full sm:size-6" />
                <span>{studyProgress.loading ? "—" : studyProgress.summary.totalPomoSessions.toLocaleString(locale)}</span>
                <span className={`h-4 w-px shrink-0 ${isBreak ? "bg-neutral-300" : "bg-white/20"}`} aria-hidden="true" />
                <Flame size={15} className={`shrink-0 ${isBreak ? "text-red-500" : "text-red-400"}`} aria-hidden="true" />
                <span>{studyProgress.loading ? "—" : studyProgress.summary.currentStreak.toLocaleString(locale)}</span>
                <span className={`h-4 w-px shrink-0 ${isBreak ? "bg-neutral-300" : "bg-white/20"}`} aria-hidden="true" />
                <Sparkles size={15} className={`shrink-0 ${isBreak ? "text-amber-600" : "text-amber-300"}`} aria-hidden="true" />
                <span className="truncate" title={t.header.goldTomatoes}>{goldenTomatoes.toLocaleString(locale)}</span>
              </Link>
              <div
                className={`pointer-events-none w-24 shrink-0 pt-0.5 text-[9px] font-black leading-tight drop-shadow sm:w-40 sm:text-[10px] ${isBreak ? "text-neutral-700" : "text-white/80"}`}
                title={`${t.header.nextCheckpoint}: ${altitudeCheckpoint.nextCheckpoint.toLocaleString(locale)} m`}
              >
                <div className="truncate">{t.header.nextCheckpoint}</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div
                    className={`h-1 min-w-0 flex-1 overflow-hidden rounded-full ${isBreak ? "bg-neutral-300" : "bg-white/20"}`}
                    role="progressbar"
                    aria-label={t.header.checkpointProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(altitudeCheckpoint.progressPercentage)}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${isBreak ? "bg-emerald-600" : "bg-emerald-400"}`}
                      style={{ width: `${altitudeCheckpoint.progressPercentage}%` }}
                    />
                  </div>
                  <span className="shrink-0 tabular-nums">
                    {altitudeCheckpoint.nextCheckpoint.toLocaleString(locale)} m
                  </span>
                </div>
              </div>
            </div>
            {IS_DEVELOPMENT && (
              <div className={`absolute bottom-3 left-3 z-40 rounded-2xl border p-2 text-[10px] font-bold shadow-lg backdrop-blur sm:bottom-5 sm:left-5 ${isBreak ? "border-violet-300 bg-white/90 text-neutral-800" : "border-violet-400/40 bg-neutral-950/85 text-white"}`}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="font-black text-violet-500">Premium Debug</span>
                  <span className="tabular-nums">{devPremiumState === "premium" ? "Premium" : "Standard"}</span>
                </div>
                <div className="flex gap-1" role="group" aria-label="Premium Debug">
                  <button
                    type="button"
                    className={`rounded-full px-2.5 py-1 transition ${devPremiumState === "standard" ? "bg-violet-500 text-white" : isBreak ? "bg-neutral-200 text-neutral-700" : "bg-neutral-800 text-neutral-300"}`}
                    aria-pressed={devPremiumState === "standard"}
                    onClick={() => setDevPremiumState("standard")}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    className={`rounded-full px-2.5 py-1 transition ${devPremiumState === "premium" ? "bg-violet-500 text-white" : isBreak ? "bg-neutral-200 text-neutral-700" : "bg-neutral-800 text-neutral-300"}`}
                    aria-pressed={devPremiumState === "premium"}
                    onClick={() => setDevPremiumState("premium")}
                  >
                    Premium
                  </button>
                </div>
              </div>
            )}
            <div data-control-toolbar className={`no-scrollbar absolute inset-x-3 top-3 z-30 flex min-w-0 max-w-full touch-pan-x items-center justify-start gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-full border p-1.5 backdrop-blur transition-colors duration-700 sm:inset-x-6 sm:top-5 sm:gap-2 sm:p-2 md:justify-between md:gap-3 ${isBreak ? "border-neutral-300 bg-white/75" : "border-neutral-800/80 bg-neutral-950/65"}`}>
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <button className={modeClass("Pomo")} aria-label={t.timerPresets.PomoDuration.replace("{minutes}", String(timer.durations.Pomo / 60))} title={t.timerPresets.PomoDuration.replace("{minutes}", String(timer.durations.Pomo / 60))} disabled={!canMutateGameData} onClick={() => selectTimerMode("Pomo")}><Pencil size={17} />{timer.durations.Pomo / 60}{t.timerPresets.minutesShort}</button>
                <button className={modeClass("break")} aria-label={t.timerPresets.breakDuration.replace("{minutes}", String(timer.durations.break / 60))} title={t.timerPresets.breakDuration.replace("{minutes}", String(timer.durations.break / 60))} disabled={!canMutateGameData} onClick={() => selectTimerMode("break")}><Coffee size={17} />{timer.durations.break / 60}{t.timerPresets.minutesShort}</button>
                <button className={quietClass} aria-label={t.timerPresets.open} title={t.timerPresets.open} disabled={!canMutateGameData} onClick={() => setTimerPresetOpen(true)}><TimerIcon size={17} /></button>
              </div>
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <button className={`${button} ${isBreak ? "bg-emerald-500 text-white" : "bg-red-500 text-neutral-950"}`} aria-label={t.header.start} title={t.header.start} disabled={!canMutateGameData || timer.running} onClick={resumeTomatoCycle}><Play size={18} fill="currentColor" /></button>
                <button className={quietClass} aria-label={t.header.pause} title={t.header.pause} disabled={!timer.running} onClick={pauseTomatoCycle}><Pause size={18} /></button>
                <button className={quietClass} aria-label={t.header.reset} title={t.header.reset} disabled={!canMutateGameData} onClick={resetTimer}><RotateCcw size={18} /></button>
                <span className="relative inline-flex shrink-0">
                  <button className={`${button} relative overflow-visible border ${isBreak ? "border-emerald-500/60" : "border-red-500/60"} ${timer.autoLoopEnabled ? isBreak ? "bg-emerald-500 text-white" : "bg-red-500 text-neutral-950" : isBreak ? "bg-white/80 text-neutral-900" : "bg-neutral-900"}`} aria-label={`${t.header.autoSwitch} ${timer.autoLoopEnabled ? t.header.on : t.header.off}`} title={t.header.autoSwitch} aria-pressed={timer.autoLoopEnabled} disabled={!canUseAutoSwitch} onClick={timer.toggleAutoLoop}>
                    <Repeat size={18} />
                    {!isPremium && (
                      <span className="pointer-events-none absolute -right-1 -top-1 grid size-[18px] place-items-center rounded-full border border-emerald-300/80 bg-white text-emerald-700 shadow-sm" aria-label={t.shop.premiumExclusive}>
                        <Gem size={9} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                  {!isPremium && (
                    <button
                      type="button"
                      className="absolute inset-0 z-10 rounded-full bg-transparent"
                      aria-label={`${t.header.premiumFeatureTitle}: ${t.header.autoSwitchPremiumDescription}`}
                      aria-haspopup="dialog"
                      aria-expanded={autoSwitchPremiumInfoOpen}
                      onClick={() => setAutoSwitchPremiumInfoOpen(true)}
                    />
                  )}
                </span>
                <span className="relative inline-flex shrink-0">
                  <button
                    className={`${button} relative overflow-visible border ${boostModeEnabled && canUseBoostMode
                      ? isBreak
                        ? "border-violet-500/70 bg-violet-100 text-violet-800"
                        : "border-violet-400/70 bg-violet-400/15 text-violet-200"
                      : isBreak
                        ? "border-neutral-300 bg-white/80 text-neutral-700"
                        : "border-neutral-700 bg-neutral-900 text-neutral-300"}`}
                    aria-label={`${t.header.boostMode} ${boostModeEnabled && canUseBoostMode ? t.header.on : t.header.off}`}
                    title={t.header.boostMode}
                    aria-pressed={boostModeEnabled && canUseBoostMode}
                    disabled={!canUseBoostMode}
                    onClick={() => {
                      if (!canUseBoostMode) return;
                      setBoostModeEnabled((current) => !current);
                    }}
                  >
                    <Zap size={18} fill={boostModeEnabled && canUseBoostMode ? "currentColor" : "none"} aria-hidden="true" />
                    {!isPremium && (
                      <span className="pointer-events-none absolute -right-1 -top-1 grid size-[18px] place-items-center rounded-full border border-emerald-300/80 bg-white text-emerald-700 shadow-sm" aria-label={t.shop.premiumExclusive}>
                        <Gem size={9} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                  {!isPremium && (
                    <button
                      type="button"
                      className="absolute inset-0 z-10 rounded-full bg-transparent"
                      aria-label={`${t.header.premiumFeatureTitle}: ${t.header.boostModeDescription}`}
                      aria-haspopup="dialog"
                      aria-expanded={boostPremiumInfoOpen}
                      onClick={() => setBoostPremiumInfoOpen(true)}
                    />
                  )}
                </span>
                {isDebugMode && (
                  <button className={`${button} border ${isBreak ? "border-emerald-500/60" : "border-red-500/60"} ${timer.debugEnabled ? isBreak ? "bg-emerald-500 text-white" : "bg-red-500 text-neutral-950" : isBreak ? "bg-white/80 text-neutral-900" : "bg-neutral-900"}`} aria-label={`${t.header.debug} ${timer.debugEnabled ? t.header.on : t.header.off}`} title={t.header.debug} aria-pressed={timer.debugEnabled} onClick={timer.toggleDebug}><Zap size={18} fill={timer.debugEnabled ? "currentColor" : "none"} /></button>
                )}
                <button className={quietClass} aria-label={t.header.openShop} title={t.header.shop} onClick={() => setShopOpen(true)}><Store size={18} /></button>
                <button className={quietClass} aria-label={t.header.openSettings} title={t.header.settings} onClick={() => setSettingsOpen(true)}><Settings size={18} /></button>
                {isDebugMode && (
                  <button
                    className={`${button} border ${debugUfoMode
                      ? isBreak
                        ? "border-cyan-500/70 bg-cyan-100 text-cyan-800"
                        : "border-cyan-400/70 bg-cyan-400/10 text-cyan-200"
                      : isBreak
                        ? "border-neutral-300 bg-white/80 text-neutral-700"
                        : "border-neutral-700 bg-neutral-900 text-neutral-300"}`}
                    aria-label={`${t.header.ufoDebugMode} ${debugUfoMode ? t.header.on : t.header.off}`}
                    title={t.header.ufoDebugMode}
                    aria-pressed={debugUfoMode}
                    onClick={() => {
                      const next = !debugUfoMode;
                      setDebugUfoMode(next);
                      if (next) setDebugCatMode(false);
                    }}
                  >
                    <Disc3 aria-hidden="true" className="text-sky-400" size={18} />
                  </button>
                )}
                {isDebugMode && (
                  <button
                    className={`${button} border ${debugCatMode
                      ? isBreak
                        ? "border-cyan-500/70 bg-cyan-100 text-cyan-800"
                        : "border-cyan-400/70 bg-cyan-400/10 text-cyan-200"
                      : isBreak
                        ? "border-neutral-300 bg-white/80 text-neutral-700"
                        : "border-neutral-700 bg-neutral-900 text-neutral-300"}`}
                    aria-label={`${t.header.catDebugMode} ${debugCatMode ? t.header.on : t.header.off}`}
                    title={t.header.catDebugMode}
                    aria-pressed={debugCatMode}
                    onClick={() => {
                      const next = !debugCatMode;
                      setDebugCatMode(next);
                      if (next) setDebugUfoMode(false);
                    }}
                  >
                    <Cat aria-hidden="true" className="text-sky-400" size={18} />
                  </button>
                )}
                {isDebugMode && (
                  <button
                    className={`${button} border ${isBreak ? "border-violet-400/50 bg-violet-100 text-violet-700" : "border-violet-400/40 bg-violet-400/10 text-violet-300"}`}
                    aria-label={t.header.shortenToTenSeconds}
                    title={t.header.setTenSeconds}
                    disabled={!canMutateGameData}
                    onClick={() => timer.setRemainingSeconds(10)}
                  >
                    <FastForward aria-hidden="true" size={18} />
                    <span className="text-[10px] tabular-nums">10s</span>
                  </button>
                )}
              </div>
            </div>

            {autoSwitchPremiumInfoOpen && !isPremium && (
              <PremiumFeatureNotice
                description={t.header.autoSwitchPremiumDescription}
                descriptionId="auto-switch-premium-info-description"
                isBreak={isBreak}
                language={language}
                onClose={() => setAutoSwitchPremiumInfoOpen(false)}
                titleId="auto-switch-premium-info-title"
              />
            )}

            {boostPremiumInfoOpen && !isPremium && (
              <PremiumFeatureNotice
                description={t.header.boostModeDescription}
                descriptionId="boost-premium-info-description"
                isBreak={isBreak}
                language={language}
                onClose={() => setBoostPremiumInfoOpen(false)}
                titleId="boost-premium-info-title"
              />
            )}

            <TimerPresetModal
              isOpen={timerPresetOpen}
              isPremium={isPremium}
              mode={timer.mode}
              running={timer.running}
              selectedPreset={selectedTimerPreset}
              copy={t.timerPresets}
              onClose={() => setTimerPresetOpen(false)}
              onRequestPremium={() => {
                setTimerPresetOpen(false);
                setShopOpen(true);
              }}
              onSelect={selectTimerPreset}
            />

            <ShopModal
              isOpen={shopOpen}
              onClose={() => setShopOpen(false)}
              gameDataReady={canMutateGameData}
              goldTomatoCount={goldenTomatoes}
              isUfoUnlocked={unlockedItems.ufo}
              isOctopusUnlocked={unlockedItems.octopus}
              currentAltitude={altitude}
              activeBuffs={activeBuffs}
              buffRemaining={buffRemaining}
              itemCounts={itemCounts}
              onUseItem={useBuffItem}
              onUnlockUfo={unlockUfo}
              onUnlockOctopus={unlockOctopus}
              onPremiumStatusChange={handlePremiumStatusChange}
              isBreak={isBreak}
              language={language}
            />
            <SettingsModal
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              language={language}
              onLanguageChange={changeLanguage}
              soundEnabled={soundEnabled}
              onSoundEnabledChange={changeSoundEnabled}
              isBreak={isBreak}
              onOpenAuth={() => setAuthOpen(true)}
              onPremiumStatusChange={handlePremiumStatusChange}
            />
            <AuthModal
              isOpen={authOpen}
              onClose={() => setAuthOpen(false)}
              isBreak={isBreak}
              language={language}
            />
            <GameDataConflictModal
              exists={gameDataSync.conflict}
              isOpen={gameDataSync.conflictOpen}
              isBreak={isBreak}
              language={language}
              busy={gameDataSync.resolvingConflict}
              hasError={gameDataSync.syncError}
              onClose={gameDataSync.closeConflict}
              onReopen={gameDataSync.reopenConflict}
              onUseAccount={() => void gameDataSync.useAccountData()}
              onUseDevice={() => void gameDataSync.useDeviceData()}
            />
            <GameDataAltitudeRecoveryModal
              exists={gameDataSync.altitudeRecovery.exists}
              isOpen={gameDataSync.altitudeRecovery.isOpen}
              isBreak={isBreak}
              language={language}
              copy={t.altitudeRecovery}
              busy={gameDataSync.altitudeRecovery.busy}
              canRecover={gameDataSync.altitudeRecovery.canRecover}
              hasError={gameDataSync.altitudeRecovery.hasError}
              detectedAltitude={gameDataSync.altitudeRecovery.detectedAltitude}
              recoveryAltitude={gameDataSync.altitudeRecovery.recoveryAltitude}
              hasRecoveryCandidate={gameDataSync.altitudeRecovery.candidateSource !== null}
              onClose={gameDataSync.closeAltitudeRecovery}
              onReopen={gameDataSync.reopenAltitudeRecovery}
              onRecover={() => void gameDataSync.recoverAltitude()}
            />
            <MultiTabControlDialog
              copy={t.tabControl}
              error={gameDataSync.controlTransfer.error}
              isBreak={isBreak}
              isWriter={gameDataSync.controlTransfer.writer}
              onClearError={gameDataSync.controlTransfer.clearError}
              onRequest={gameDataSync.controlTransfer.request}
              status={gameDataSync.controlTransfer.status}
              supported={gameDataSync.controlTransfer.supported}
            />
            {gameDataSync.backupAvailable && !gameDataSync.conflict && (
              <GameDataBackupNotice
                language={language}
                isBreak={isBreak}
                busy={gameDataSync.resolvingConflict}
                onRestore={() => void gameDataSync.restoreGuestBackup()}
                onDiscard={gameDataSync.discardGuestBackup}
              />
            )}
            {gameDataSync.syncError && !gameDataSync.conflict && (
              <button
                type="button"
                className={`absolute bottom-16 left-1/2 z-40 -translate-x-1/2 rounded-full border px-4 py-2 text-xs font-black shadow-xl backdrop-blur transition sm:bottom-20 ${isBreak ? "border-rose-300 bg-rose-50/95 text-rose-900 hover:bg-rose-100" : "border-rose-400/50 bg-neutral-900/95 text-rose-200 hover:bg-neutral-800"}`}
                onClick={gameDataSync.retrySync}
              >
                {language === "ja" ? "ゲームデータ同期を再試行" : "Retry game data sync"}
              </button>
            )}
            <TimerModeSwitchDialog
              isOpen={pendingTimerMode !== null}
              isBreak={isBreak}
              title={t.timer.modeSwitchTitle}
              description={t.timer.modeSwitchDescription}
              cancelLabel={t.timer.modeSwitchCancel}
              confirmLabel={t.timer.modeSwitchConfirm}
              onCancel={cancelTimerModeSwitch}
              onConfirm={confirmTimerModeSwitch}
            />
            <RewardModal
              rewardOpen={!isPremium && rewardOpen}
              rewardWatching={!isPremium && rewardWatching}
              rewardSeconds={rewardSeconds}
              itemRewardOpen={itemRewardOpen}
              itemReward={pendingItemReward}
              isBreak={isBreak}
              disabled={!canMutateGameData}
              language={language}
              onStartVideo={() => {
                if (!gameMutationAllowedRef.current || isPremium) return;
                setRewardSeconds(5);
                setRewardWatching(true);
              }}
              onSkipVideo={() => openPendingItemReward(false)}
              onItemRewardDismiss={dismissItemReward}
            />
          </section>
        </div>
      </main>
    </>
  );
}
