"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";

import { StudyPackSchema } from "@/lib/schema";
import type { StudyPack } from "@/lib/types";

export type StudyPackState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: StudyPack; requestId: number }
  | { status: "error"; message: string; code: string | null };

const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

const NETWORK_ERROR_MESSAGE =
  "Could not reach the server. Check your connection and try again.";
const INVALID_RESPONSE_MESSAGE =
  "The server returned an unexpected response. Please try again.";
const FALLBACK_ERROR_MESSAGE =
  "Unable to generate a study pack right now. Please try again.";

export function useStudyPack() {
  const [state, setState] = useState<StudyPackState>({ status: "idle" });
  const activeRequest = useRef<AbortController | null>(null);
  const nextRequestId = useRef(0);

  useEffect(() => {
    return () => {
      activeRequest.current?.abort();
    };
  }, []);

  const generate = useCallback(async (notes: string) => {
    activeRequest.current?.abort();

    const controller = new AbortController();
    activeRequest.current = controller;
    const requestId = nextRequestId.current + 1;
    nextRequestId.current = requestId;

    setState({ status: "loading" });

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notes }),
        signal: controller.signal,
      });

      const payload: unknown = await response.json().catch(() => null);

      if (controller.signal.aborted || activeRequest.current !== controller) {
        return;
      }

      if (!response.ok) {
        const errorPayload = ErrorResponseSchema.safeParse(payload);
        setState({
          status: "error",
          message: errorPayload.success
            ? errorPayload.data.error.message
            : FALLBACK_ERROR_MESSAGE,
          code: errorPayload.success ? errorPayload.data.error.code : null,
        });
        return;
      }

      const studyPack = StudyPackSchema.safeParse(payload);

      if (!studyPack.success) {
        setState({
          status: "error",
          message: INVALID_RESPONSE_MESSAGE,
          code: "INVALID_RESPONSE",
        });
        return;
      }

      setState({
        status: "success",
        data: studyPack.data,
        requestId,
      });
    } catch {
      if (controller.signal.aborted || activeRequest.current !== controller) {
        return;
      }

      setState({
        status: "error",
        message: NETWORK_ERROR_MESSAGE,
        code: "NETWORK_ERROR",
      });
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
      }
    }
  }, []);

  return { state, generate };
}
