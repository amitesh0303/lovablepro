# Developer Resources

A curated list of resources for building Lovable-style AI app builders.

---

## 1. Lovable System Prompts & Tools

**Link:** [x1xhlol/system-prompts-and-models-of-ai-tools – Lovable/](https://github.com/x1xhlol/system-prompts-and-models-of-ai-tools/tree/main/Lovable)

**Why it's relevant:**
This repo contains leaked/researched system prompts from Lovable and other AI coding tools. It gives you a ground-truth reference for how production agents are actually prompted — tool definitions, tone, constraints, and file operation patterns.

**Patterns to copy:**
- "Keep explanations short" — Lovable's agent doesn't write essays; it shows progress in 1–2 sentences.
- "Never re-read files already in context" — A key token-saving instruction that reduces latency and cost.
- The four-tool pattern (`create`, `update`, `delete`, `read`) — Simple, composable, and hard to misuse.
- Explicit constraint: "Do not run arbitrary shell commands" — Prevents prompt injection abuse.

---

## 2. e2b Code Interpreter SDK

**Link:** [e2b.dev/docs/code-interpreter](https://e2b.dev/docs/code-interpreter)

**Why it's relevant:**
The `@e2b/code-interpreter` package is the heart of LovablePro's sandboxing layer. The docs cover creating sandboxes, reading/writing files, running commands, and exposing ports.

**Patterns to copy:**
- `sandbox.getHost(port)` — The simplest way to get a public HTTPS URL for any port in a sandbox. Essential for delivering the preview URL.
- `sandbox.files.write(path, content)` — Atomic file write; no need to shell out.
- `Sandbox.create(templateId)` — Fast sandbox creation when a pre-built template is used. Always build a custom template.

---

## 3. e2b Custom Templates

**Link:** [e2b.dev/docs/sandbox-template](https://e2b.dev/docs/sandbox-template)

**Why it's relevant:**
Without a custom template, every sandbox cold-start installs Node.js dependencies from scratch, taking 2–5 minutes. A custom Docker-based template pre-bakes the dependencies, reducing cold start to ~5–15 seconds.

**Patterns to copy:**
- Use `FROM e2bdev/code-interpreter:latest` as the base.
- Pre-run `npm install` inside the Dockerfile to cache `node_modules`.
- Pin dependency versions in the sandbox `package.json` to avoid surprise breakages.

---

## 4. OpenRouter AI SDK Provider

**Link:** [github.com/openrouter/openrouter-ai-sdk-provider](https://github.com/openrouter/openrouter-ai-sdk-provider)

**Why it's relevant:**
OpenRouter gives you access to hundreds of models (GPT-4o, Claude, Gemini, etc.) via a single API key. The `@openrouter/ai-sdk-provider` package integrates seamlessly with Vercel's AI SDK, enabling streaming and tool calls.

**Patterns to copy:**
- Use `createOpenRouter({ apiKey })` to initialize the provider.
- Model selector: `openrouter("openai/gpt-4o-mini")` for cost-effective generation, switch to `openai/gpt-4o` for quality.
- Tool calling is handled by the AI SDK — just pass `tools: { ... }` to `streamText()`.

---

## 5. Vercel AI SDK (`ai` package)

**Link:** [sdk.vercel.ai/docs](https://sdk.vercel.ai/docs)

**Why it's relevant:**
The Vercel AI SDK abstracts streaming, tool calling, and multi-step agent loops. The `streamText()` function with `maxSteps` enables a ReAct-style agent loop where the LLM can call tools iteratively.

**Patterns to copy:**
- `streamText({ model, system, prompt, tools, maxSteps })` — The core agent entrypoint.
- `fullStream` async iterator — Gives you granular access to tokens, tool calls, and errors.
- `maxSteps: 20` — Limits the agent to 20 tool-call iterations per prompt, preventing infinite loops.

---

## 6. Framer Motion

**Link:** [framer.com/motion](https://www.framer.com/motion/)

**Why it's relevant:**
Smooth animations are a key part of the "beautiful output" promise. Framer Motion's `AnimatePresence` + layout animations make tab transitions feel native.

**Patterns to copy:**
- `AnimatePresence mode="wait"` for tab switching — fades out the old tab, fades in the new one.
- `layoutId` for shared element transitions — used for the active tab indicator.
- Keep animation durations short (100–200ms) — users are watching the app build; snappy > flashy.

---

## 7. CodeMirror 6

**Link:** [codemirror.net](https://codemirror.net/)

**Why it's relevant:**
CodeMirror 6 is the gold standard for embeddable code editors. Unlike Monaco (which embeds VS Code), CodeMirror is lightweight, modular, and works well in React apps.

**Patterns to copy:**
- `@uiw/react-codemirror` for easy React integration.
- `EditorView.editable.of(false)` for read-only mode — users can view but not edit (the LLM edits).
- `vscodeDark` theme from `@uiw/codemirror-theme-vscode` — familiar and beautiful.

---

## 8. xterm.js

**Link:** [xtermjs.org](https://xtermjs.org/)

**Why it's relevant:**
xterm.js is a full terminal emulator for the browser. Used for the Terminal panel to display real-time agent/tool output with ANSI color codes.

**Patterns to copy:**
- Use `FitAddon` to auto-resize the terminal to its container.
- Write ANSI color codes manually to color-code tool names, timestamps, etc.
- Set `cursorBlink: true` and `cursorStyle: "bar"` for a modern terminal feel.
