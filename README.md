# CodeVerse — AI-Powered Universal Code Translator

> **Write Once. Understand Everywhere.**

![CodeVerse System Architecture — Translation Pipeline](client/public/how-it-works.jpg)

CodeVerse is a full-stack, behavior-preserving code translator built with **React, TypeScript, Vite, Tailwind CSS, Monaco Editor, Express, and MongoDB**. It analyzes source code structure, generates an intermediate representation and interactive flowchart, translates via a pluggable LLM provider, validates the target output, and compares runtime results inside isolated execution sandboxes.

---

## Features

- **10 Supported Languages (Extensible Registry):** Java, Python, C, C++, JavaScript, TypeScript, C#, PHP, Go, Rust.
- **Auto Language Detection:** Weighted signature & disambiguation detector with confidence scores and matched signals.
- **Dual Monaco Editor Workspace:** Syntax highlighting, folding, auto-indent, multiple themes (`vs-dark`, `hc-black`, `light`), paste/upload/clear, copy/download/format, swap languages, and `Ctrl/Cmd + Enter` shortcut.
- **AI Code Understanding & IR:** Real **TypeScript Compiler AST** parsing for JavaScript/TypeScript plus structural analyzers for the other 8 languages. Extracts purpose, logic, functions, variables, conditionals, loops, I/O, dependencies, warnings, and IR.
- **3 Translation Modes:** *Logic Preservation*, *Native Translation*, and *Optimized Translation*.
- **Pluggable AI Provider Abstraction:** Supports **Google Gemini**, **OpenAI**, **Anthropic**, or any **OpenAI-compatible** endpoint (`LLM_BASE_URL`). Never fakes AI output when no key is configured — offers an explicit, clearly badged **Demo Mode** for built-in samples.
- **Interactive Code Flow Visualization:** Step-through execution flowchart with node inspector and jump-to-line integration.
- **Isolated Code Execution (Zero Host Execution):** Supports ephemeral **Docker** containers (`--network=none`, `--memory`, `--cpus`, `--pids-limit`, `--cap-drop=ALL`, `--read-only`, timeout) or external **Piston** / **Judge0** APIs. If no sandbox is available, execution refuses to run untrusted code directly on the host.
- **Intelligent Output Comparison:** Multi-test-case runner comparing exact, line-ending, whitespace, numeric-tolerance, and JSON-structural equivalence. Only marks translations **Verified** when both programs actually run in a sandbox and match.
- **Authentication, Dashboard & History:** Sign up, login, logout, profile preferences, scrypt password hashing, JWT sessions, search/filter history, reopen saved projects, and translation stats.
- **MongoDB with Local Fallback:** Uses MongoDB (`MONGODB_URI`) via Mongoose as the primary database. In local development without MongoDB running, falls back transparently to a local JSON store (`server/data/codeverse-store.json`) and surfaces the active storage backend via `/api/health`.

---

## Project Structure

```
CodeVerse/
├── package.json              # Root scripts (concurrent dev, build, typecheck)
├── .env.example              # Environment variable template
├── docker-compose.yml        # Optional MongoDB + self-hosted Piston sandbox
├── server/                   # Express + TypeScript backend
│   └── src/
│       ├── index.ts
│       ├── config.ts
│       ├── middleware/       # JWT auth & error handling
│       ├── models/           # Mongoose schemas (User, Translation)
│       ├── storage/          # Repository (MongoDB + local JSON fallback)
│       ├── routes/           # health, auth, translate, execute, translations
│       └── services/         # languages, detector, analyzer, aiProvider, validator, executor, comparator, demoData, security
└── client/                   # React + Vite + TypeScript + Monaco frontend
    └── src/
        ├── pages/            # LandingPage, TranslatorPage, DashboardPage, AuthPage, ProfilePage
        ├── components/       # Navbar, Footer, Logo, MonacoCodeEditor, AnalysisPanel, FlowchartViewer, OutputComparisonPanel, Toast
        ├── context/          # ThemeContext, AuthContext
        ├── services/         # Typed API client
        └── data/             # Language registry helpers
```

---

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Set at least one AI provider key for live translations (optional for exploring Demo Mode):

```env
GEMINI_API_KEY=your_gemini_key_here
# or OPENAI_API_KEY=your_openai_key_here
# or ANTHROPIC_API_KEY=your_anthropic_key_here
# or LLM_BASE_URL=http://localhost:11434/v1  (Ollama / Groq / OpenRouter / vLLM)
```

### 3. (Optional) Start MongoDB & Sandbox

```bash
docker compose up -d
```

For code execution, CodeVerse auto-detects:
1. Local **Docker** daemon (runs hardened ephemeral containers with `--network=none`).
2. **Piston** API (`PISTON_API_URL=http://localhost:2000/api/v2`).
3. **Judge0** API (`JUDGE0_API_URL=...`).

If none are available, the UI honestly reports `Sandbox Not Active` and refuses to execute untrusted code on the host.

### 4. Run in Development

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Health endpoint: `http://localhost:5000/api/health`

### 5. Build for Production

```bash
npm run build
npm run start
```

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Status of AI provider, sandbox runner, and storage backend |
| `GET` | `/api/languages` | Supported language registry |
| `GET` | `/api/samples` | Built-in demo sample programs |
| `POST` | `/api/detect` | Auto-detect source language with confidence signals |
| `POST` | `/api/analyze` | Static analysis, IR, and execution flowchart generation |
| `POST` | `/api/translate` | Full translation pipeline (supports explicit `demoMode: true`) |
| `POST` | `/api/execute` | Execute code in isolated sandbox |
| `POST` | `/api/compare` | Run both programs on identical test cases & compare outputs |
| `POST` | `/api/auth/signup` | Register a new account |
| `POST` | `/api/auth/login` | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Current user profile |
| `PATCH` | `/api/auth/me` | Update user preferences |
| `GET` | `/api/translations` | Search/filter user translation history |
| `POST` | `/api/translations` | Save a translation project |
| `GET` | `/api/translations/stats` | User dashboard statistics |
| `DELETE` | `/api/translations/:id` | Delete a saved translation |

---

## Security Notes

- API keys are kept strictly server-side in `.env` and never exposed to the client bundle.
- User-submitted code is **never** executed via `eval` or unsandboxed `child_process` on the host server.
- Passwords are hashed with per-user random salts via Node's `crypto.scryptSync` and verified with `timingSafeEqual`.
- Express routes are protected with `helmet`, CORS allowlist, Zod input validation, and rate limiting.
