# AI Chat App

A ChatGPT-style AI chat application built with React and powered by OpenRouter API. Users can have context-aware conversations with an AI assistant that remembers previous messages in the session.

**Live Demo:** [Your Vercel URL here]

---

## Features

- Chat-based UI with user and AI message bubbles
- Context-aware conversation (last 20 messages sent with each request)
- "AI is typing..." loading indicator
- Auto-scroll to the latest message
- Send message with Enter key or Send button
- Error handling with user-friendly messages
- Responsive layout for mobile and desktop

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| Vite | Build tool and dev server |
| Vercel Functions | Server-side chat endpoint |
| OpenRouter API | AI model integration (GPT-3.5 Turbo) |

---

## Project Structure

```
ai-chat-app/
├── src/
│   ├── components/
│   │   ├── ChatInput.jsx   # Input box, send button, API call logic
│   │   └── ChatWindow.jsx  # Message list with auto-scroll
│   ├── App.jsx             # Root component, state management
│   └── main.jsx            # Entry point
├── .env                    # API key (not committed to git)
├── .gitignore
└── package.json
```

---

## Getting Started Locally

### Prerequisites

- Node.js 22.12+ (or 20.19+)
- An [OpenRouter](https://openrouter.ai) account with an API key

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-chat-app.git
cd ai-chat-app
```

### 2. Install dependencies

```bash
npm install
```

## Chat API setup on Vercel

The browser calls `/api/chat`; only the Vercel server function calls OpenRouter.
If a real key was previously bundled using `VITE_APP_KEY`, revoke it in
[OpenRouter Keys](https://openrouter.ai/settings/keys). A redeploy alone does not
invalidate a key that was already public.

Set these in the [Vercel project environment](https://vercel.com/docs/environment-variables)
before redeploying:

- `OPENROUTER_API_KEY`: a fresh OpenRouter key with a low credit limit.
- `CHAT_APP_PASSCODE`: an independent, randomly generated passcode of at
  least 24 characters (for example generate one with `openssl rand -hex 24`).
  Enter this passcode, not the OpenRouter key, in the app.
- `OPENROUTER_MODEL`: required server-side model ID enabled for your OpenRouter
  account (for example, `google/gemini-2.5-flash-lite` if available).

Do not prefix secrets with `VITE_`. Remove the old `VITE_APP_KEY` setting.
Keep the passcode private; use a mock or add proper user authentication and
rate limits before opening access to the public. Use `vercel dev` in an
authorized Vercel workspace to run the Vite UI and its API together. Plain
`npm run dev` serves the UI only. Run `node --test` for keyless API tests.

## Author

**Prakash Devapujyula**
