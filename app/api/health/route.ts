import { isLLMConfigured } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      // Boolean only — never expose the key, model, or base URL.
      llmConfigured: isLLMConfigured(),
    },
    {
      headers: {
        "cache-control": "no-store",
      },
    },
  );
}
