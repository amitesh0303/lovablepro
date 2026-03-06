# Known Issues & Open Problems

This document tracks known issues, edge cases, and open engineering problems in LovablePro V0.

---

## 1. Vite Version Issues Inside e2b Sandboxes

### Problem

The latest Vite releases (6.x+) have introduced breaking changes that can cause failures inside sandboxed environments:

**Hypothetical error with Vite 6.x in a sandbox:**

```
Error: Cannot find module '@vitejs/plugin-react'
  at /home/user/project/node_modules/.pnpm/...

VITE v6.0.0  ready in 2ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://0.0.0.0:5173/

[vite] Internal server error: Failed to resolve import "react/jsx-dev-runtime"
  Plugin: vite:import-analysis
  File: /home/user/project/src/main.tsx
```

**Root cause:** Vite 6.x changed how it resolves ESM imports in certain Node.js environments. The `@vitejs/plugin-react` versions < 4.3 are incompatible with Vite 6.

**Workaround:** Pin Vite to `^5.4.0` in the sandbox project template:

```json
{
  "devDependencies": {
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.1"
  }
}
```

> 📸 **Screenshot placeholder:** _Add a screenshot here showing the Vite error in the terminal panel and the broken preview iframe._

### Additional Vite sandbox issues

| Issue | Vite version | Workaround |
|---|---|---|
| `ERR_MODULE_NOT_FOUND` for `react/jsx-dev-runtime` | 6.0+ | Pin to ^5.4.0 |
| HMR WebSocket fails with `CORS` error | All | Set `server.host: '0.0.0.0'` in vite.config |
| `ENOSPC: no space left` for inotify watches | All | Increase `fs.inotify.max_user_watches` in sandbox |
| Tailwind purge not working in dev | All | Add `content: ['./index.html', './src/**/*.{ts,tsx}']` explicitly |

---

## 2. Streaming LLM Tool Call Results Into the Live Sandbox

### Problem

When the LLM calls a file tool (e.g., `createFile` → writes `src/App.tsx`), the file is written to the sandbox immediately. Vite's HMR should pick up the change and reload the preview. However, there are race conditions:

1. The LLM may call multiple file tools in rapid succession.
2. Vite may trigger multiple full-page reloads, causing the preview to flicker.
3. The SSE stream and the file writes happen on separate async channels.
4. If the LLM produces a partial file (mid-token-stream), Vite may reload with broken code.

### Current behavior

Files are written atomically (one tool call = one `sandbox.files.write()` call), so partial file writes are not an issue. However, rapid sequential writes can still cause excessive Vite reloads.

### Proposed solutions

#### Solution A: WebSocket-based reload coordination

```
Backend                    Frontend
   │                          │
   │── SSE: tool call ────────►│
   │                          │ (show "Updating..." overlay)
   │  [LLM writes files]      │
   │                          │
   │── SSE: done ─────────────►│
   │                          │ (remove overlay, preview already reloaded via HMR)
```

Add a WebSocket channel between backend and frontend. When the agent finishes all file writes for a single "turn", send a `done` signal. The frontend overlays "Updating…" on the preview iframe until then.

**Implementation sketch:**
```typescript
// backend: after all tool calls in a step complete
ws.send(JSON.stringify({ type: "turn-complete", sessionId }));

// frontend: hide overlay on "turn-complete"
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === "turn-complete") setIsUpdating(false);
};
```

#### Solution B: Message queue with debounced reload

Use a message queue (e.g., BullMQ / in-process) to batch file writes:

1. Tool calls push write operations to a queue.
2. A worker flushes the queue after 500ms of inactivity.
3. A single `vite.hot.send({ type: 'full-reload' })` is triggered once.

This prevents multiple reloads for multi-file changes.

#### Solution C: Callback pattern (simplest, already partially implemented)

The current approach — each `createFile`/`updateFile` tool call writes immediately, and Vite HMR handles the reload — is already "solution C." It works but causes flicker for large changes.

**Enhancement:** add `sandbox.commands.run("touch /tmp/reload-trigger")` after all writes complete, and have Vite watch that file to trigger a coordinated full reload.

---

## 3. Session Store Not Persistent

**Issue:** The in-memory `sessionSandboxes` Map is lost on server restart.

**Impact:** All user sessions are invalidated on deploy.

**Fix:** Use Redis or a persistent store. See [day-3-e2b-managed.md](./day-3-e2b-managed.md#sandbox-session-persistence) for details.

---

## 4. Large File Context Window Waste

**Issue:** The LLM may re-read files that are already in context, wasting tokens and increasing latency.

**Mitigation already implemented:**
- System prompt explicitly says "Do not re-read files already in context unless changes likely affected them."
- The `readFile` tool should be called sparingly.

**Future improvement:** Track which files were written in the current session and include them in the system context automatically, so the LLM never needs to call `readFile` for them.

---

## 5. No Auth / Rate Limiting

**Issue:** The `/prompt` endpoint has no authentication or rate limiting in V0.

**Risk:** Anyone with the URL can create sandboxes (which cost money).

**Fix for production:**
1. Add JWT authentication middleware.
2. Rate-limit per user/IP (e.g., 10 prompts/hour on free tier).
3. Implement a credit/billing system (usage-based).
