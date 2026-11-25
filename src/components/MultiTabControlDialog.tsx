"use client";

import { useEffect, useRef, useState } from "react";
import type { TranslationDictionary } from "@/utils/translations";

type MultiTabControlDialogProps = {
  copy: TranslationDictionary["tabControl"];
  error: "busy" | "save-failed" | "timeout" | "unsafe-state" | null;
  isBreak: boolean;
  isWriter: boolean;
  onClearError: () => void;
  onRequest: () => void;
  status: "idle" | "requesting" | "preparing" | "acquiring";
  supported: boolean;
};

export function MultiTabControlDialog({
  copy,
  error,
  isBreak,
  isWriter,
  onClearError,
  onRequest,
  status,
  supported,
}: MultiTabControlDialogProps) {
  const [open, setOpen] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const switching = status !== "idle";

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = requestAnimationFrame(() => cancelRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !switching) {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const first = cancelRef.current;
      const last = confirmRef.current;
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [open, switching]);

  if (isWriter) return null;

  const errorText = error === "save-failed"
    ? copy.errors.saveFailed
    : error === "unsafe-state"
      ? copy.errors.unsafeState
      : error === "timeout"
        ? copy.errors.timeout
        : error === "busy"
          ? copy.errors.busy
          : null;

  return (
    <>
      <aside
        className={`absolute bottom-16 left-1/2 z-50 flex w-[min(calc(100%-1.5rem),30rem)] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-3 py-2 shadow-xl backdrop-blur sm:bottom-20 ${isBreak ? "border-neutral-300 bg-white/95 text-neutral-900" : "border-neutral-700 bg-neutral-900/95 text-white"}`}
        aria-live="polite"
      >
        <p className="min-w-0 text-xs font-bold leading-snug">
          {switching ? copy.switching : errorText ?? (supported ? copy.waiting : copy.unsupported)}
        </p>
        {!switching && supported && (
          <button
            type="button"
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black transition ${isBreak ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-red-500 text-neutral-950 hover:bg-red-400"}`}
            onClick={() => {
              onClearError();
              setOpen(true);
            }}
          >
            {copy.open}
          </button>
        )}
      </aside>

      {open && (
        <div
          className="absolute inset-0 z-[110] grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={() => {
            if (!switching) setOpen(false);
          }}
        >
          <section
            className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl sm:p-6 ${isBreak ? "border-emerald-300 bg-white text-neutral-950" : "border-neutral-700 bg-neutral-900 text-white"}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tab-control-title"
            aria-describedby="tab-control-description"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="tab-control-title" className="text-lg font-black sm:text-xl">{copy.title}</h2>
            <p id="tab-control-description" className={`mt-3 text-sm leading-relaxed ${isBreak ? "text-neutral-600" : "text-neutral-300"}`}>
              {switching ? copy.switching : copy.description}
            </p>
            {errorText && <p className="mt-3 text-sm font-bold text-rose-500" role="alert">{errorText}</p>}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={switching}
                className={`rounded-2xl border px-4 py-3 text-sm font-black transition disabled:opacity-50 ${isBreak ? "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100" : "border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700"}`}
                onClick={() => setOpen(false)}
              >
                {copy.cancel}
              </button>
              <button
                ref={confirmRef}
                type="button"
                disabled={switching}
                className={`rounded-2xl px-4 py-3 text-sm font-black transition disabled:opacity-50 ${isBreak ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-red-500 text-neutral-950 hover:bg-red-400"}`}
                onClick={() => {
                  onRequest();
                  setOpen(false);
                }}
              >
                {switching ? copy.switching : copy.confirm}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
