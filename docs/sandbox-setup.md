# Sandbox Setup Guide

This guide describes how to build and publish the LovablePro e2b sandbox template used to run Vite + React + Tailwind projects inside isolated sandboxes.

---

## Prerequisites

- Node.js 20+
- An [e2b account](https://e2b.dev) with an API key
- e2b CLI

---

## 1. Install the e2b CLI

```bash
# macOS (Homebrew)
brew install e2b

# or via npm
npm install -g @e2b/cli
```

---

## 2. Authenticate

```bash
e2b auth login
```

Follow the browser prompt to log in with your e2b account. Your API key is stored at `~/.e2b`.

---

## 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your keys:

```bash
cp .env.example .env
```

```ini
E2B_API_KEY=e2b_xxxxxxxx
OPENROUTER_API_KEY=sk-or-xxxxxxxx
```

---

## 4. Review the Dockerfile

The sandbox template is defined in `e2b.Dockerfile` at the project root. It:

1. Starts from `e2bdev/code-interpreter:latest` (Debian + Node 20)
2. Creates `/home/user/project` as the project workspace
3. Pre-installs npm dependencies so sandbox start-up is fast

---

## 5. Build the template

```bash
e2b template build \
  --dockerfile e2b.Dockerfile \
  --name lovablepro-vite \
  -c "npm install && npm run dev"
```

This command:
- Builds the Docker image
- Pushes it to e2b's registry
- Returns a **template ID** like `abcd1234`

Copy the template ID into your `.env`:

```ini
E2B_TEMPLATE_ID=abcd1234
```

---

## 6. Verify the template

```bash
e2b sandbox run --template abcd1234 --cmd "node --version && ls /home/user/project"
```

Expected output:
```
v20.x.x
node_modules  package.json  package-lock.json
```

---

## 7. Pinned Vite version

We pin Vite to `^5.4.0` to avoid known issues with the latest Vite releases inside sandboxes. See [docs/problems.md](./problems.md) for a full breakdown of Vite version issues.

---

## 8. How sandboxes are used at runtime

1. A user submits a prompt via `POST /prompt`.
2. The backend calls `Sandbox.create(TEMPLATE_ID)` (or reuses an existing sandbox for the session).
3. The LLM agent writes project files into `/home/user/project` via the four file tools.
4. The Vite dev server (already running at port 5173) hot-reloads on file changes.
5. `sandbox.getHost(5173)` returns the public HTTPS URL of the dev server, which is returned to the frontend as the preview URL.

---

## 9. Sandbox lifecycle

| Event | Action |
|---|---|
| New session | Create fresh sandbox, scaffold project, start Vite |
| Existing session | Reuse sandbox (ping-check), skip scaffold |
| Sandbox timeout | e2b auto-terminates after idle period (configurable) |
| Error | Backend returns 503; frontend shows error state |

---

## 10. Cost considerations

e2b charges per sandbox-minute. To keep costs low:
- Reuse sandboxes per session ID rather than creating a new one per prompt.
- Set a short idle timeout in the e2b dashboard.
- For production, implement explicit sandbox teardown when a session ends.
