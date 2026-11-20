"use client";

import { useEffect, useState } from "react";

import {
  isLanguage,
  LANGUAGE_STORAGE_KEY,
  type Language,
} from "@/utils/translations";

export const LANGUAGE_CHANGE_EVENT = "pomotm:language-change";

function detectBrowserLanguage(): Language {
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

function readStoredLanguage(): Language {
  const browserLanguage = detectBrowserLanguage();
  try {
    const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(storedLanguage) ? storedLanguage : browserLanguage;
  } catch {
    return browserLanguage;
  }
}

export function useStoredLanguage(): Language {
  const [language, setLanguage] = useState<Language>("ja");

  useEffect(() => {
    const syncLanguage = () => {
      const nextLanguage = readStoredLanguage();
      setLanguage(nextLanguage);
      document.documentElement.lang = nextLanguage;
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === LANGUAGE_STORAGE_KEY) syncLanguage();
    };

    syncLanguage();
    window.addEventListener("storage", handleStorage);
    window.addEventListener(LANGUAGE_CHANGE_EVENT, syncLanguage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(LANGUAGE_CHANGE_EVENT, syncLanguage);
    };
  }, []);

  return language;
}
