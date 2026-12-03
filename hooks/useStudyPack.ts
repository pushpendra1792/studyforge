"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";

import {
  getUserMessage,
  isErrorCode,
  type ErrorCode,
} from "@/lib/errors";
import { StudyPackSchema } from "@/lib/schema";
import type { StudyPack } from "@/lib/types";

export type StudyPackState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: StudyPack; requestId: number }
  | {
      status: "error";
      code: ErrorCode;
      message: string;
      retryable: boolean;
      retryAfterSeconds: number | null;
      requestId: number;
    };

const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

// The route may legitimately take up to 300 seconds (primary + fallback +
// one validation retry). Stay just above that budget so the server's own
// timeout and cleanup always win over the client abort.
const CLIENT_TIMEOUT_MS = 305_000;

const OFFLINE_MESSAGE =
  "You appear to be offline. Check your connection and try again.";
const NETWORK_MESSAGE =
  "Could not reach the server. Check your connection and try again.";
const TIMEOUT_MESSAGE =
  "The request took too long to finish. Check your connection and try again.";
const INVALID_MODEL_OUTPUT_MESSAGE =
  "The AI returned a study pack we could not use. Please try again.";

function readRetryAfter(response: Response): number | null {
  const raw = response.headers.get("retry-after");

  if (!raw) {
    return null;
  }

  const seconds = Number.parseInt(raw, 10);

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }

  // Keep a broken or hostile header from producing an endless countdown.
  return Math.min(seconds, 3600);
}

function errorState(
  requestId: number,
  code: ErrorCode,
  message: string,
  retryAfterSeconds: number | null = null,
): StudyPackState {
  return {
    status: "error",
    requestId,
    code,
    message,
    retryable: getUserMessage(code).retryable,
    retryAfterSeconds,
  };
}

export function useStudyPack() {
  const [state, setState] = useState<StudyPackState>({ status: "idle" });
  const activeRequest = useRef<AbortController | null>(null);
  const nextRequestId = useRef(0);

  useEffect(() => {
    return () => {
      const controller = activeRequest.current;
      activeRequest.current = null;
      controller?.abort();
    };
  }, []);

  const generate = useCallback(async (notes: string) => {
    // A genuinely new submit replaces the old request. The page also guards
    // against rapid double submits synchronously.
    activeRequest.current?.abort();

    const controller = new AbortController();
    activeRequest.current = controller;

    const requestId = nextRequestId.current + 1;
    nextRequestId.current = requestId;
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    setState({ status: "loading" });

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notes }),
        signal: controller.signal,
      });

      const retryAfterSeconds = readRetryAfter(response);

      // Read as text first so an HTML error page, empty body, or proxy page
      // cannot throw during response.json().
      let payload: unknown = null;
      try {
        const text = await response.text();
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = null;
      }

      if (controller.signal.aborted || activeRequest.current !== controller) {
        return;
      }

      if (!response.ok) {
        const parsedError = ErrorResponseSchema.safeParse(payload);
        const code =
          parsedError.success && isErrorCode(parsedError.data.error.code)
            ? parsedError.data.error.code
            : "UNKNOWN";

        setState(
          errorState(
            requestId,
            code,
            getUserMessage(code).message,
            code === "RATE_LIMITED" ? retryAfterSeconds : null,
          ),
        );
        return;
      }

      const studyPack = StudyPackSchema.safeParse(payload);

      if (!studyPack.success) {
        setState(
          errorState(
            requestId,
            "INVALID_MODEL_OUTPUT",
            INVALID_MODEL_OUTPUT_MESSAGE,
          ),
        );
        return;
      }

      setState({
        status: "success",
        data: studyPack.data,
        requestId,
      });
    } catch {
      if (activeRequest.current !== controller) {
        return;
      }

      if (timedOut) {
        setState(errorState(requestId, "TIMEOUT", TIMEOUT_MESSAGE));
        return;
      }

      const offline =
        typeof navigator !== "undefined" && navigator.onLine === false;

      setState(
        offline
          ? errorState(requestId, "UNKNOWN", OFFLINE_MESSAGE)
          : errorState(requestId, "UNKNOWN", NETWORK_MESSAGE),
      );
    } finally {
      window.clearTimeout(timeoutId);

      if (activeRequest.current === controller) {
        activeRequest.current = null;
      }
    }
  }, []);

  return { state, generate };
}
