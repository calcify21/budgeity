import type { ExecutionStep } from "../components/ai/types";

interface StreamOptions {
  url: string;
  headers: Record<string, string>;
  body: Record<string, any>;
  signal?: AbortSignal;
  onStep: (steps: ExecutionStep[]) => void;
}

/**
 * Streams Server-Sent Events from POST /api/chat/stream, emitting live
 * backend execution steps as they run and resolving with the final response.
 */
export async function streamAiChat({
  url,
  headers,
  body,
  signal,
  onStep,
}: StreamOptions): Promise<any> {
  const res = await fetch(url, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify(body),
  });

  const contentType = res.headers.get("content-type") || "";

  // Graceful fallback if endpoint returns plain JSON (e.g. error status or older server)
  if (!res.ok) {
    let errMsg = `Server returned ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.error) errMsg = errData.error;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  if (!contentType.includes("text/event-stream") || !res.body) {
    return await res.json();
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let finalResult: any = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";

    for (const block of blocks) {
      const lines = block.split("\n");
      let eventName = "message";
      const dataLines: string[] = [];

      for (const line of lines) {
        if (line.startsWith(":")) continue; // SSE comment / keepalive
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }

      if (dataLines.length === 0) continue;
      const rawData = dataLines.join("\n");

      let parsed: any;
      try {
        parsed = JSON.parse(rawData);
      } catch {
        continue;
      }

      if (eventName === "step" && Array.isArray(parsed?.steps)) {
        onStep(parsed.steps);
      } else if (eventName === "result") {
        finalResult = parsed;
      } else if (eventName === "error") {
        throw new Error(parsed?.error || "Stream error");
      }
    }
  }

  if (!finalResult) {
    throw new Error("Connection closed before receiving a response.");
  }

  return finalResult;
}
