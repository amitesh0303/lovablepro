# Lovable vs Cursor: Positioning for AI Coding Tool Founders

A numbered list of key differences to consider when deciding which type of AI coding tool to build.

---

1. **Cursor heavily indexes the full codebase** — Cursor ingests the entire repository into a semantic index (embeddings + AST graph) at startup. This is a significant infrastructure challenge: you need a fast ingestion pipeline, a vector store, and incremental re-indexing on file changes. Lovable-style tools avoid this by scoping to a single project sandbox, making the context window tractable.

2. **Cursor uses a custom tab-completion model at edit-time** — Cursor ships a fine-tuned code completion model that runs on-device or on fast inference infrastructure, optimized for low-latency "ghost text" suggestions. Building this requires ML infra investment and ongoing model training. Lovable-style tools focus on full-feature generation from natural language, not inline completion.

3. **Cursor favors concise LLM responses, while Lovable-style agents can be more verbose and UX-guided** — Cursor users are developers who want code, not prose. Its prompts are tuned for short, precise completions. Lovable targets non-developers and agencies who benefit from more explanation ("I just added a hero section with a gradient background and a CTA button"). The UX expectations are fundamentally different.

4. **Cursor is IDE-first; Lovable is browser-first** — Cursor embeds in VS Code or ships its own Electron app. Lovable (and LovablePro) run entirely in the browser with a live preview iframe. This makes Lovable easier to onboard ("just open a URL") but limits access to local file systems.

5. **Cursor targets individual developers; Lovable targets builders who don't want to write code** — Cursor's power user is a senior engineer who wants AI to speed up their existing workflow. Lovable's user is an agency founder, marketer, or product manager who wants to skip the coding entirely. Different ICPs = different positioning, pricing, and success metrics.

6. **Sandbox orchestration is unique to Lovable-style tools** — Cursor runs code in the user's local environment. Lovable-style tools must maintain cloud sandboxes for every user, adding cost, complexity, and latency. This is the hardest engineering problem in the category — and also the biggest moat if solved well.

7. **Lovable-style tools need fast time-to-first-preview** — The product's "wow" moment is when the user sees their app appear in the preview iframe within seconds of typing a prompt. This requires: fast sandbox cold-start, immediate SSE URL delivery, and Vite HMR. Cursor's equivalent wow moment is "ghost text completes my function" — fundamentally different latency profile.
