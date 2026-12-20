import assert from "node:assert/strict";
import { test } from "node:test";
import chat from "../api/chat.mjs";

const passcode = "fake-passcode-for-local-test-only";
const messages = [{ role: "user", content: "Explain useState." }];

test("chat API: configuration, access, validation, successful reply, upstream errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    assert.fail("Rejected requests must not call the model");
  });
  const post = (body = { messages }, supplied = passcode) =>
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Chat-Passcode": supplied },
      body: JSON.stringify(body),
    });

  const saved = { ...process.env };
  try {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.CHAT_APP_PASSCODE;
    delete process.env.OPENROUTER_MODEL;
    assert.equal((await chat.fetch(new Request("http://localhost/api/chat"))).status, 405);
    assert.equal((await chat.fetch(post())).status, 503);

    process.env.OPENROUTER_API_KEY = "mock-server-key";
    process.env.CHAT_APP_PASSCODE = passcode;
    assert.equal((await chat.fetch(post())).status, 503);
    process.env.OPENROUTER_MODEL = "mock/unit-test-model";
    assert.equal((await chat.fetch(post({ messages }, ""))).status, 401);
    assert.equal((await chat.fetch(post({ messages: [] }))).status, 400);
    assert.equal((await chat.fetch(post({ messages: [{ role: "user", content: "a".repeat(135000) }] }))).status, 413);
    assert.equal(fetch.mock.callCount(), 0);

    fetch.mock.mockImplementation(async (url, options) => {
      assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
      assert.equal(options.headers.Authorization, "Bearer mock-server-key");
      assert.equal(options.headers["X-Chat-Passcode"], undefined);
      const input = JSON.parse(options.body);
      assert.equal(input.model, "mock/unit-test-model");
      assert.equal(input.max_tokens, 700);
      assert.deepEqual(input.messages.slice(1), messages);
      return Response.json({ choices: [{ message: { content: "It tracks component state." } }] });
    });
    const result = await chat.fetch(post({ messages, model: "ignored-model" }));
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.deepEqual(await result.json(), {
      message: { role: "assistant", content: "It tracks component state." },
    });
    assert.equal(fetch.mock.callCount(), 1);

    fetch.mock.mockImplementation(async () => Response.json({ secretDetails: "not for the client" }, { status: 500 }));
    const failed = await chat.fetch(post());
    assert.equal(failed.status, 502);
    assert.equal((await failed.json()).secretDetails, undefined);
  } finally {
    for (const key of ["OPENROUTER_API_KEY", "CHAT_APP_PASSCODE", "OPENROUTER_MODEL"]) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});
