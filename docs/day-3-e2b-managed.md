# Day 3: e2b Managed Sandboxes – Implementation Guide

This document summarizes the e2b-based sandboxing approach already implemented in LovablePro and provides guidance on when to stay with managed e2b vs migrate to self-hosted Kubernetes.

---

## What is e2b?

[e2b](https://e2b.dev) is a managed sandbox service for running arbitrary code safely in cloud VMs. Each sandbox is a short-lived, isolated environment with a full Linux filesystem, Node.js, and a network-accessible port.

LovablePro uses e2b's `@e2b/code-interpreter` SDK to:

1. Create a fresh sandbox per user session.
2. Write project files into the sandbox via `sandbox.files.write()`.
3. Execute shell commands via `sandbox.commands.run()`.
4. Expose the Vite dev server via `sandbox.getHost(5173)`.

---

## Implemented flow

```
User prompt → POST /prompt
    │
    ▼
getOrCreateSandbox(sessionId)
    │
    ├─ new session ──► Sandbox.create(TEMPLATE_ID)
    │                        │
    │                        ▼
    │                  scaffoldProject()
    │                  - write all initial files
    │                  - npm install (2–3 min first time; faster with template)
    │                  - npm run dev (starts Vite, non-blocking)
    │
    └─ existing session ──► reuse (ping check)
    │
    ▼
sandbox.getHost(5173) → "abc123.e2b.dev"
    │
    ▼
SSE event: { type: "preview", url: "https://abc123.e2b.dev" }
    │
    ▼
runAgent() – streams LLM tokens + file tool calls
    │
    ├─ createFile / updateFile → sandbox.files.write()
    ├─ readFile → sandbox.files.read()
    └─ deleteFile → sandbox.commands.run("rm -f ...")
    │
    ▼
Vite HMR hot-reloads the preview automatically
```

---

## Key SDK patterns

### Create a sandbox

```typescript
import { Sandbox } from "@e2b/code-interpreter";

// Using a custom template (recommended for speed)
const sandbox = await Sandbox.create("your-template-id");

// Using the default template (slower; downloads Node.js + dependencies at runtime)
const sandbox = await Sandbox.create();
```

### Write a file

```typescript
await sandbox.files.write("/home/user/project/src/App.tsx", content);
```

### Run a shell command

```typescript
const result = await sandbox.commands.run("ls /home/user/project", {
  timeoutMs: 10_000,
});
console.log(result.stdout);
```

### Get the preview URL

```typescript
// Returns the public hostname for port 5173 (Vite dev server)
const host = sandbox.getHost(5173);
const url = `https://${host}`;
```

### Close a sandbox

```typescript
await sandbox.kill();
```

---

## Environment variables required

| Variable | Description |
|---|---|
| `E2B_API_KEY` | Your e2b API key from https://e2b.dev/dashboard |
| `E2B_TEMPLATE_ID` | Template ID from `e2b template build` (optional; falls back to default) |

---

## Custom template benefits

Without a custom template, every sandbox cold-start requires:
- Installing Node.js dependencies (~2–5 min)
- This makes the time-to-first-preview very slow

With a custom template (see `e2b.Dockerfile`):
- Dependencies are pre-installed in the image
- Cold-start drops to ~5–15 seconds
- The Vite dev server starts almost immediately

**Always build and use a custom template in production.**

---

## Known limitations of managed e2b

1. **Cost**: Sandboxes are billed per second. Leaving sandboxes idle is wasteful.
2. **Sandbox persistence**: Sandboxes do not persist across server restarts (in-memory session store).
3. **File watchers**: Vite HMR requires inotify; works fine inside e2b sandboxes.
4. **Port exposure**: Only HTTP(S) ports are exposed; WebSockets work via the same host URL.
5. **Concurrent limits**: Check your e2b plan for max concurrent sandboxes.

---

## When to prefer managed e2b vs self-hosted k8s

| Scenario | Recommendation |
|---|---|
| Early stage / MVP | ✅ Managed e2b |
| < 100 concurrent users | ✅ Managed e2b |
| Rapid iteration needed | ✅ Managed e2b |
| > 500 concurrent users | Consider k8s |
| Custom runtime requirements | k8s |
| Cost > $2K/month | Evaluate k8s migration |
| Multi-region required | e2b (has regions) or k8s |

---

## Sandbox session persistence

The current implementation stores sandboxes in a `Map<sessionId, Sandbox>` in memory. This means:

- Server restart loses all sessions.
- Horizontal scaling is not supported without a distributed store.

**To fix for production:**

1. Replace the in-memory map with Redis.
2. Store `{ sandboxId, previewUrl, createdAt }` per session.
3. On server restart, call `Sandbox.connect(sandboxId)` to reconnect to existing sandboxes.

```typescript
// Future: reconnect to an existing sandbox
const sandbox = await Sandbox.connect(existingSandboxId);
```

---

## Monitoring

e2b provides a dashboard at https://e2b.dev/dashboard with:
- Active sandbox count
- Sandbox runtime minutes
- API call history
- Error logs

For production, set up alerts when monthly usage exceeds your budget threshold.
