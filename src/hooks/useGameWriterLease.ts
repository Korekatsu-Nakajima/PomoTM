"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GAME_CONTROL_CHANNEL_NAME,
  GAME_CONTROL_RESERVATION_MS,
  GAME_WRITER_LOCK_NAME,
  isGameControlMessage,
  shouldYieldToReservedTransfer,
  type GameControlMessage,
  type GameControlTransferFailure,
  type GameControlTransferPayload,
} from "@/lib/tabControlTransfer";

type LockManagerLike = {
  request<T>(name: string, options: { mode: "exclusive" }, callback: () => Promise<T>): Promise<T>;
};

type TransferReservation = {
  requestId: string;
  requesterTabId: string;
  expiresAt: number;
};

export type IncomingControlTransfer = TransferReservation & {
  targetReady: boolean;
};

export type GameWriterLeaseState = {
  writer: boolean;
  transferSupported: boolean;
  transferStatus: "idle" | "requesting" | "preparing" | "acquiring";
  transferError: GameControlTransferFailure | null;
  incomingTransfer: IncomingControlTransfer | null;
  receivedPayload: GameControlTransferPayload | null;
  requestTransfer: () => void;
  clearTransferError: () => void;
  rejectIncomingTransfer: (reason: GameControlTransferFailure) => void;
  releaseIncomingTransfer: (payload: GameControlTransferPayload) => boolean;
  consumeReceivedPayload: () => void;
};

const createId = () => globalThis.crypto?.randomUUID?.()
  ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function useGameWriterLease(): GameWriterLeaseState {
  const tabIdRef = useRef(createId());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const releaseRef = useRef<(() => void) | null>(null);
  const writerRef = useRef(false);
  const pendingRequestRef = useRef<TransferReservation | null>(null);
  const incomingRef = useRef<IncomingControlTransfer | null>(null);
  const reservationRef = useRef<TransferReservation | null>(null);
  const handoffPayloadRef = useRef<GameControlTransferPayload | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const incomingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [writer, setWriter] = useState(false);
  const [transferSupported, setTransferSupported] = useState(false);
  const [transferStatus, setTransferStatus] = useState<GameWriterLeaseState["transferStatus"]>("idle");
  const [transferError, setTransferError] = useState<GameControlTransferFailure | null>(null);
  const [incomingTransfer, setIncomingTransfer] = useState<IncomingControlTransfer | null>(null);
  const [receivedPayload, setReceivedPayload] = useState<GameControlTransferPayload | null>(null);

  const post = useCallback((message: GameControlMessage) => {
    channelRef.current?.postMessage(message);
  }, []);

  const clearRequestTimeout = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }, []);

  const failPendingRequest = useCallback((reason: GameControlTransferFailure) => {
    const pending = pendingRequestRef.current;
    if (pending) post({ type: "cancel", requestId: pending.requestId, requesterTabId: tabIdRef.current });
    pendingRequestRef.current = null;
    reservationRef.current = null;
    handoffPayloadRef.current = null;
    clearRequestTimeout();
    setTransferStatus("idle");
    setTransferError(reason);
  }, [clearRequestTimeout, post]);

  useEffect(() => {
    let disposed = false;
    const locks = (navigator as Navigator & { locks?: LockManagerLike }).locks;
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(GAME_CONTROL_CHANNEL_NAME);
    channelRef.current = channel;
    queueMicrotask(() => {
      if (!disposed) setTransferSupported(Boolean(locks && channel));
    });
    if (!locks) return () => {
      disposed = true;
      channel?.close();
      channelRef.current = null;
    };

    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const acquire = async () => {
      if (disposed) return;
      try {
        await locks.request(GAME_WRITER_LOCK_NAME, { mode: "exclusive" }, async () => {
          if (disposed) return;
          const reservation = reservationRef.current;
          if (shouldYieldToReservedTransfer(reservation, tabIdRef.current, Date.now())) return;

          writerRef.current = true;
          setWriter(true);
          const pending = pendingRequestRef.current;
          if (pending) {
            const payload = handoffPayloadRef.current;
            if (!payload) {
              writerRef.current = false;
              setWriter(false);
              failPendingRequest("timeout");
              return;
            }
            setReceivedPayload(payload);
            post({ type: "acquired", requestId: pending.requestId, requesterTabId: tabIdRef.current });
            pendingRequestRef.current = null;
            reservationRef.current = null;
            handoffPayloadRef.current = null;
            clearRequestTimeout();
            setTransferStatus("idle");
            setTransferError(null);
          }
          await new Promise<void>((resolve) => {
            releaseRef.current = resolve;
          });
          releaseRef.current = null;
          writerRef.current = false;
          if (!disposed) setWriter(false);
        });
      } catch {
        if (!disposed) {
          setWriter(false);
          failPendingRequest("unsafe-state");
        }
      }
      if (!disposed) retryTimer = setTimeout(() => void acquire(), 25);
    };

    const handleMessage = (event: MessageEvent<unknown>) => {
      if (!isGameControlMessage(event.data)) return;
      const message = event.data;
      if (message.requesterTabId === tabIdRef.current && message.type === "request") return;

      if (message.type === "request") {
        if (!writerRef.current) return;
        if (incomingRef.current) {
          post({ type: "rejected", requestId: message.requestId, requesterTabId: message.requesterTabId, reason: "busy" });
          return;
        }
        const next = {
          requestId: message.requestId,
          requesterTabId: message.requesterTabId,
          expiresAt: Date.now() + GAME_CONTROL_RESERVATION_MS,
          targetReady: false,
        };
        incomingRef.current = next;
        setIncomingTransfer(next);
        post({ type: "prepare", requestId: next.requestId, requesterTabId: next.requesterTabId, expiresAt: next.expiresAt });
        if (incomingTimeoutRef.current) clearTimeout(incomingTimeoutRef.current);
        incomingTimeoutRef.current = setTimeout(() => {
          if (incomingRef.current?.requestId !== next.requestId) return;
          post({ type: "rejected", requestId: next.requestId, requesterTabId: next.requesterTabId, reason: "timeout" });
          incomingRef.current = null;
          setIncomingTransfer(null);
        }, GAME_CONTROL_RESERVATION_MS);
        return;
      }

      if (message.type === "prepare" && message.requesterTabId === tabIdRef.current) {
        const pending = pendingRequestRef.current;
        if (!pending || pending.requestId !== message.requestId) return;
        reservationRef.current = message;
        pendingRequestRef.current = message;
        setTransferStatus("preparing");
        post({ type: "ready", requestId: message.requestId, requesterTabId: tabIdRef.current });
        return;
      }

      if (message.type === "prepare") {
        reservationRef.current = message;
        return;
      }

      if (message.type === "ready") {
        const incoming = incomingRef.current;
        if (!incoming || incoming.requestId !== message.requestId || incoming.requesterTabId !== message.requesterTabId) return;
        const next = { ...incoming, targetReady: true };
        incomingRef.current = next;
        setIncomingTransfer(next);
        return;
      }

      if (message.type === "handoff" && message.requesterTabId === tabIdRef.current) {
        const pending = pendingRequestRef.current;
        if (!pending || pending.requestId !== message.requestId) return;
        handoffPayloadRef.current = message.payload;
        setTransferStatus("acquiring");
        return;
      }

      if (message.type === "acquired") {
        const incoming = incomingRef.current;
        if (incoming?.requestId === message.requestId) {
          if (incomingTimeoutRef.current) clearTimeout(incomingTimeoutRef.current);
          incomingTimeoutRef.current = null;
          incomingRef.current = null;
          setIncomingTransfer(null);
        }
        reservationRef.current = null;
        return;
      }

      if (message.type === "cancel") {
        const incoming = incomingRef.current;
        if (incoming?.requestId === message.requestId) {
          if (incomingTimeoutRef.current) clearTimeout(incomingTimeoutRef.current);
          incomingTimeoutRef.current = null;
          incomingRef.current = null;
          setIncomingTransfer(null);
        }
        if (reservationRef.current?.requestId === message.requestId) reservationRef.current = null;
        return;
      }

      if (message.type === "rejected") {
        if (reservationRef.current?.requestId === message.requestId) reservationRef.current = null;
        if (message.requesterTabId === tabIdRef.current) {
          const pending = pendingRequestRef.current;
          if (pending?.requestId === message.requestId) failPendingRequest(message.reason);
        }
      }
    };

    channel?.addEventListener("message", handleMessage);
    void acquire();
    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      clearRequestTimeout();
      if (incomingTimeoutRef.current) clearTimeout(incomingTimeoutRef.current);
      releaseRef.current?.();
      releaseRef.current = null;
      channel?.removeEventListener("message", handleMessage);
      channel?.close();
      channelRef.current = null;
    };
  }, [clearRequestTimeout, failPendingRequest, post]);

  const requestTransfer = useCallback(() => {
    if (writerRef.current || !transferSupported || pendingRequestRef.current) return;
    const requestId = createId();
    const pending = {
      requestId,
      requesterTabId: tabIdRef.current,
      expiresAt: Date.now() + GAME_CONTROL_RESERVATION_MS,
    };
    pendingRequestRef.current = pending;
    setTransferError(null);
    setTransferStatus("requesting");
    post({ type: "request", requestId, requesterTabId: tabIdRef.current });
    clearRequestTimeout();
    timeoutRef.current = setTimeout(() => failPendingRequest("timeout"), GAME_CONTROL_RESERVATION_MS);
  }, [clearRequestTimeout, failPendingRequest, post, transferSupported]);

  const rejectIncomingTransfer = useCallback((reason: GameControlTransferFailure) => {
    const incoming = incomingRef.current;
    if (!incoming) return;
    post({ type: "rejected", requestId: incoming.requestId, requesterTabId: incoming.requesterTabId, reason });
    if (incomingTimeoutRef.current) clearTimeout(incomingTimeoutRef.current);
    incomingTimeoutRef.current = null;
    incomingRef.current = null;
    setIncomingTransfer(null);
  }, [post]);

  const releaseIncomingTransfer = useCallback((payload: GameControlTransferPayload) => {
    const incoming = incomingRef.current;
    if (!writerRef.current || !incoming?.targetReady || !releaseRef.current) return false;
    post({ type: "handoff", requestId: incoming.requestId, requesterTabId: incoming.requesterTabId, payload });
    reservationRef.current = incoming;
    releaseRef.current();
    return true;
  }, [post]);

  return {
    writer,
    transferSupported,
    transferStatus,
    transferError,
    incomingTransfer,
    receivedPayload,
    requestTransfer,
    clearTransferError: () => setTransferError(null),
    rejectIncomingTransfer,
    releaseIncomingTransfer,
    consumeReceivedPayload: () => setReceivedPayload(null),
  };
}
