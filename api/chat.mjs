import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "node:process";

const endpoint = "https://openrouter.ai/api/v1/chat/completions";
const maxBody = 128 * 1024;
const digest = (value) => createHash("sha256").update(value).digest();
const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
const error = (message, status, headers) => json({ error: message }, status, headers);

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return error("Method not allowed.", 405, { Allow: "POST" });
    }
    const key = env.OPENROUTER_API_KEY?.trim();
    const passcode = env.CHAT_APP_PASSCODE?.trim();
    const model = env.OPENROUTER_MODEL?.trim();
    if (!key || !passcode || passcode.length < 24 || !model) {
      return error("Chat is not configured.", 503);
    }
    const supplied = request.headers.get("X-Chat-Passcode") ?? "";
    if (!timingSafeEqual(digest(supplied), digest(passcode))) {
      return error("Check your app passcode.", 401);
    }
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return error("Expected JSON.", 415);
    }
    if (Number(request.headers.get("content-length")) > maxBody) {
      return error("Message history is too large.", 413);
    }

    let messages;
    try {
      if (!request.body) return error("Missing request body.", 400);
      let size = 0;
      const chunks = [];
      for await (const chunk of request.body) {
        size += chunk.byteLength;
        if (size > maxBody) return error("Message history is too large.", 413);
        chunks.push(chunk);
      }
      ({ messages } = JSON.parse(new TextDecoder().decode(
        new Uint8Array(await new Blob(chunks).arrayBuffer()),
      )));
    } catch {
      return error("Invalid JSON.", 400);
    }

    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20 ||
        messages.at(-1)?.role !== "user" ||
        messages.some((item) => !item || !["user", "assistant"].includes(item.role) ||
          typeof item.content !== "string" || !item.content.trim() || item.content.length > 4000)) {
      return error("Invalid message history.", 400);
    }

    try {
      const upstream = await fetch(endpoint, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "X-Title": "AI Chat App",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: "You are a helpful React expert." },
            ...messages.map(({ role, content }) => ({ role, content })),
          ],
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (upstream.status === 429) return error("Chat is busy. Try again shortly.", 429);
      if (!upstream.ok) return error("Chat service is temporarily unavailable.", 502);
      const result = await upstream.json();
      const content = result?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        return error("Chat service returned no reply.", 502);
      }
      return json({ message: { role: "assistant", content: content.slice(0, 4000) } });
    } catch (cause) {
      return cause?.name === "TimeoutError"
        ? error("Chat took too long. Try again.", 504)
        : error("Chat service is temporarily unavailable.", 502);
    }
  },
};
