"use client";

import { useEffect, useRef } from "react";

type TimerModeSwitchDialogProps = {
  cancelLabel: string;
  confirmLabel: string;
  description: string;
  isBreak: boolean;
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
};

export function TimerModeSwitchDialog({
  cancelLabel,
  confirmLabel,
  description,
  isBreak,
  isOpen,
  onCancel,
  onConfirm,
  title,
}: TimerModeSwitchDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const focusFrame = window.requestAnimationFrame(() => cancelButtonRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== "Tab") return;

      const first = cancelButtonRef.current;
      const last = confirmButtonRef.current;
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-[100] grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onCancel}
    >
      <section
        className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl sm:p-6 ${isBreak ? "border-emerald-300 bg-white text-neutral-950" : "border-neutral-700 bg-neutral-900 text-white"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="timer-mode-switch-title"
        aria-describedby="timer-mode-switch-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="timer-mode-switch-title" className="text-lg font-black sm:text-xl">
          {title}
        </h2>
        <p
          id="timer-mode-switch-description"
          className={`mt-3 text-sm leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}
        >
          {description}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            ref={cancelButtonRef}
            type="button"
            className={`rounded-2xl border px-4 py-3 text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${isBreak ? "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 focus:ring-emerald-500 focus:ring-offset-white" : "border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700 focus:ring-red-400 focus:ring-offset-neutral-900"}`}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            className={`rounded-2xl px-4 py-3 text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${isBreak ? "bg-emerald-500 text-white hover:bg-emerald-600 focus:ring-emerald-500 focus:ring-offset-white" : "bg-red-500 text-neutral-950 hover:bg-red-400 focus:ring-red-400 focus:ring-offset-neutral-900"}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
