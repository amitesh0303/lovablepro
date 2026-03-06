import "dotenv/config";
import path from "path";
import express, { Request, Response } from "express";
import cors from "cors";
import { Sandbox } from "@e2b/code-interpreter";
import { runAgent, scaffoldProject, validatePrompt } from "../agent/index.js";

const PORT = parseInt(process.env.PORT ?? "3000", 10);
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";
const E2B_TEMPLATE_ID = process.env.E2B_TEMPLATE_ID;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY ?? "";

// In-memory session store: sessionId → sandbox
// In production, use Redis or a persistent store.
const sessionSandboxes = new Map<string, Sandbox>();

async function getOrCreateSandbox(sessionId: string): Promise<Sandbox> {
  const existing = sessionSandboxes.get(sessionId);
  if (existing) {
    // Verify sandbox is still alive
    try {
      await existing.commands.run("echo ok", { timeoutMs: 5_000 });
      return existing;
    } catch {
      sessionSandboxes.delete(sessionId);
    }
  }

  const sandbox = await (E2B_TEMPLATE_ID
    ? Sandbox.create(E2B_TEMPLATE_ID)
    : Sandbox.create());

  // Scaffold the Vite React project into the fresh sandbox
  await scaffoldProject(sandbox);

  sessionSandboxes.set(sessionId, sandbox);
  return sandbox;
}

const app = express();

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

/**
 * POST /prompt
 * Body: { prompt: string, sessionId?: string }
 *
 * Returns immediately with the sandbox preview URL (so the frontend can
 * show the iframe right away), then streams LLM events via SSE.
 */
app.post("/prompt", async (req: Request, res: Response): Promise<void> => {
  const { prompt, sessionId } = req.body as {
    prompt: string;
    sessionId?: string;
  };

  // Validate input
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const validationError = validatePrompt(prompt);
  if (validationError) {
    res.status(422).json({ error: validationError });
    return;
  }

  if (!OPENROUTER_API_KEY) {
    res.status(500).json({ error: "OPENROUTER_API_KEY is not configured" });
    return;
  }

  const sid = sessionId ?? `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  let sandbox: Sandbox;
  try {
    sandbox = await getOrCreateSandbox(sid);
  } catch (err) {
    console.error("Sandbox creation failed:", err);
    res.status(503).json({ error: "Failed to create sandbox. Check E2B credentials." });
    return;
  }

  // Get the Vite dev server URL immediately
  const previewHost = sandbox.getHost(5173);
  const previewUrl = `https://${previewHost}`;

  // Set up SSE for streaming LLM output
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Send the preview URL right away so the frontend can show the iframe
  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent("preview", { url: previewUrl, sessionId: sid });

  // Run the LLM agent in the background
  runAgent({
    prompt,
    sandbox,
    openRouterApiKey: OPENROUTER_API_KEY,
    onToken: (token) => {
      sendEvent("token", { text: token });
    },
    onToolCall: (toolName, args) => {
      sendEvent("tool", { toolName, args });
    },
    onFinish: () => {
      sendEvent("done", { sessionId: sid });
      res.end();
    },
  }).catch((err: unknown) => {
    console.error("Agent error:", err);
    sendEvent("error", { message: String(err) });
    res.end();
  });
});

/**
 * GET /files
 * Returns a read-only file tree of the current project.
 */
app.get("/files", async (req: Request, res: Response): Promise<void> => {
  const sessionId = req.query.sessionId as string | undefined;
  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  const sandbox = sessionSandboxes.get(sessionId);
  if (!sandbox) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  try {
    const result = await sandbox.commands.run(
      "find /home/user/project -type f | sort"
    );
    const files = (result.stdout ?? "")
      .split("\n")
      .filter(Boolean)
      .map((p) => p.replace("/home/user/project/", ""));
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

/**
 * GET /file?path=...&sessionId=...
 * Returns the content of a specific file (read-only).
 */
app.get("/file", async (req: Request, res: Response): Promise<void> => {
  const sessionId = req.query.sessionId as string | undefined;
  const filePath = req.query.path as string | undefined;

  if (!sessionId || !filePath) {
    res.status(400).json({ error: "sessionId and path are required" });
    return;
  }

  const sandbox = sessionSandboxes.get(sessionId);
  if (!sandbox) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  // Prevent path traversal: resolve the path and verify it stays within project root
  const PROJECT_ROOT = "/home/user/project";
  const resolved = path.resolve(PROJECT_ROOT, filePath.replace(/^\/+/, ""));
  if (!resolved.startsWith(PROJECT_ROOT + "/") && resolved !== PROJECT_ROOT) {
    res.status(400).json({ error: "Invalid file path" });
    return;
  }
  const fullPath = resolved;

  try {
    const content = await sandbox.files.read(fullPath);
    res.json({ path: filePath, content });
  } catch {
    res.status(404).json({ error: `File not found: ${filePath}` });
  }
});

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", sessions: sessionSandboxes.size });
});

app.listen(PORT, () => {
  console.log(`🚀 LovablePro backend running on http://localhost:${PORT}`);
  console.log(`   CORS origin: ${FRONTEND_URL}`);
  console.log(`   e2b template: ${E2B_TEMPLATE_ID ?? "(default)"}`);
});
