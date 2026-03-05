# LovablePro – AI App Builder

A Lovable-style AI-powered web app builder. Describe what you want, and watch it appear in a live preview.

```
┌───────────────────┬──────────────────────────────┐
│  Chat Panel       │  Preview / Terminal / Code    │
│                   │                               │
│  [User prompt]    │  ┌──────────────────────────┐ │
│  [AI response]    │  │  Live Vite preview iframe │ │
│  [Tool calls]     │  │  (updates in real time)   │ │
│                   │  └──────────────────────────┘ │
│  [input box]      │                               │
└───────────────────┴──────────────────────────────┘
```

## Architecture

| Layer | Tech |
|---|---|
| Frontend | React + Vite + TypeScript + Tailwind + Framer Motion |
| Backend | Express + TypeScript |
| LLM | OpenRouter (`openai/gpt-4o-mini`) via Vercel AI SDK |
| Sandboxing | e2b (`@e2b/code-interpreter`) |
| Code Editor | CodeMirror 6 (`@uiw/react-codemirror`) |
| Terminal | xterm.js |
| Components | Storybook |

## Quick Start

### 1. Configure environment variables

```bash
cp .env.example .env
# Fill in OPENROUTER_API_KEY and E2B_API_KEY
```

### 2. Install backend dependencies

```bash
npm install
```

### 3. Install frontend dependencies

```bash
cd src/frontend && npm install && cd ../..
```

### 4. Start the backend

```bash
npm run dev
# Backend runs on http://localhost:3000
```

### 5. Start the frontend

```bash
cd src/frontend && npm run dev
# Frontend runs on http://localhost:5173
```

### 6. (Optional) Build the e2b sandbox template

See [docs/sandbox-setup.md](docs/sandbox-setup.md) for full instructions.

```bash
e2b template build --dockerfile e2b.Dockerfile --name lovablepro-vite -c "npm run dev"
```

### 7. (Optional) Run Storybook

```bash
cd src/frontend && npm run storybook
# Storybook runs on http://localhost:6006
```

## Project Structure

```
lovablepro/
├── src/
│   ├── server/
│   │   └── index.ts          # Express server (POST /prompt, GET /files, GET /file)
│   ├── agent/
│   │   └── index.ts          # LLM agent (OpenRouter + Vercel AI SDK)
│   ├── tools/
│   │   └── index.ts          # 4 file tools (createFile, updateFile, deleteFile, readFile)
│   ├── prompt.ts             # System prompt + initial Vite project scaffold
│   └── frontend/
│       ├── src/
│       │   ├── App.tsx        # Root layout
│       │   ├── components/    # ChatPanel, PreviewPanel, TerminalPanel, CodePanel, TabBar
│       │   ├── hooks/         # useChat, useFiles
│       │   └── stories/       # Storybook stories for each component
│       ├── .storybook/        # Storybook config
│       ├── package.json
│       └── vite.config.ts
├── docs/
│   ├── sandbox-setup.md
│   ├── day-2-k8s-architecture.md
│   ├── day-3-e2b-managed.md
│   ├── problems.md
│   ├── lovable-vs-cursor.md
│   └── resources.md
├── e2b.Dockerfile             # Sandbox template
├── package.json               # Backend dependencies
├── tsconfig.json
└── .env.example
```

## API

### `POST /prompt`

Start a new coding session. Returns a stream of Server-Sent Events.

**Request:**
```json
{
  "prompt": "Build a landing page with a hero section",
  "sessionId": "optional-existing-session-id"
}
```

**SSE Events:**
| Event | Payload | Description |
|---|---|---|
| `preview` | `{ url, sessionId }` | Preview URL (sent immediately) |
| `token` | `{ text }` | LLM text token |
| `tool` | `{ toolName, args }` | Tool call event |
| `done` | `{ sessionId }` | Agent finished |
| `error` | `{ message }` | Error occurred |

### `GET /files?sessionId=...`

Returns the file tree of the current project.

### `GET /file?sessionId=...&path=...`

Returns the content of a specific file.

### `GET /health`

Returns server status.

## Documentation

- [Sandbox Setup](docs/sandbox-setup.md) – How to build and deploy the e2b template
- [Day 2: Kubernetes Architecture](docs/day-2-k8s-architecture.md) – Future self-hosted k8s design
- [Day 3: e2b Managed](docs/day-3-e2b-managed.md) – Current e2b implementation details
- [Known Problems](docs/problems.md) – Vite issues, streaming challenges, open TODOs
- [Lovable vs Cursor](docs/lovable-vs-cursor.md) – Positioning for founders
- [Resources](docs/resources.md) – Curated links for building in this space

## License

MIT