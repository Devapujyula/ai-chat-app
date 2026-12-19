import { useState } from "react";

function ChatInput({ setMessages, messages, setLoading, loading }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [passcode, setPasscode] = useState("");

  const handleSend = async () => {
    const content = input.trim();
    if (!content || loading) return;
    if (!passcode.trim()) {
      setError("Enter your app passcode first.");
      return;
    }

    const next = [...messages, { role: "user", content }];
    setError("");
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Chat-Passcode": passcode.trim(),
        },
        body: JSON.stringify({ messages: next.slice(-20) }),
        signal: AbortSignal.timeout(25_000),
      });
      const result = await response.json();
      if (!response.ok || typeof result?.message?.content !== "string") {
        setError(result?.error || "Chat is temporarily unavailable. Try again.");
        setMessages(messages);
        setInput(content);
        return;
      }
      setMessages([...next, result.message]);
    } catch {
      setError("Could not reach the chat service. Try again.");
      setMessages(messages);
      setInput(content);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: "10px" }}>
      <label style={{ display: "block", marginBottom: 8 }}>
        App passcode{" "}
        <input
          type="password"
          autoComplete="off"
          value={passcode}
          disabled={loading}
          onChange={(e) => setPasscode(e.target.value)}
        />
      </label>
      <div
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
        }}
      >
        <input
          value={input}
          maxLength={4000}
          disabled={loading}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder="Type a message..."
          style={{
            flex: 1,
            padding: "10px",
            borderRadius: "8px",
            border: "1px solid #ccc",
            outline: "none",
            fontSize: "14px",
          }}
        />

        <button
          onClick={handleSend}
          disabled={loading}
          style={{
            padding: "10px 16px",
            backgroundColor: loading ? "#999" : "#007bff",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          Send
        </button>
      </div>

      {error && <p role="alert" style={{ color: "red", marginTop: "5px" }}>{error}</p>}
    </div>
  );
}

export default ChatInput;
