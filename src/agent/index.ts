import { streamText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { Sandbox } from "@e2b/code-interpreter";
import { buildFileTools } from "../tools/index.js";
import { SYSTEM_PROMPT, initialFileStructure } from "../prompt.js";

const MODEL_ID = "openai/gpt-4o-mini";

/**
 * Detect whether the user prompt is asking for Next.js or defaults to Vite/React.
 */
function detectFramework(prompt: string): "next" | "vite" {
  const lower = prompt.toLowerCase();
  if (
    lower.includes("next.js") ||
    lower.includes("nextjs") ||
    lower.includes("next js")
  ) {
    return "next";
  }
  return "vite";
}

/**
 * Validate a user prompt. Returns an error string if the prompt should be rejected,
 * or null if the prompt is acceptable.
 */
export function validatePrompt(prompt: string): string | null {
  const lower = prompt.toLowerCase();

  const destructive = [
    "rm -rf",
    "format c:",
    "drop database",
    "delete all",
    "wipe everything",
    "destroy",
  ];
  for (const word of destructive) {
    if (lower.includes(word)) {
      return `That request ("${word}") looks destructive and cannot be executed. Please describe what you'd like to build instead.`;
    }
  }

  if (prompt.trim().length < 5) {
    return "Please describe what you'd like to build (at least a few words).";
  }

  return null;
}

export interface AgentRunOptions {
  prompt: string;
  sandbox: Sandbox;
  openRouterApiKey: string;
  onToken?: (token: string) => void;
  onToolCall?: (toolName: string, args: unknown) => void;
  onFinish?: () => void;
}

/**
 * Scaffold the initial Vite React project files into a fresh sandbox.
 */
export async function scaffoldProject(sandbox: Sandbox): Promise<void> {
  const PROJECT_ROOT = "/home/user/project";
  await sandbox.commands.run(`mkdir -p "${PROJECT_ROOT}"`);

  for (const [relativePath, content] of Object.entries(initialFileStructure)) {
    const dir = relativePath.includes("/")
      ? `${PROJECT_ROOT}/${relativePath.substring(0, relativePath.lastIndexOf("/"))}`
      : PROJECT_ROOT;
    await sandbox.commands.run(`mkdir -p "${dir}"`);
    await sandbox.files.write(`${PROJECT_ROOT}/${relativePath}`, content);
  }

  // Install dependencies (uses pre-cached node_modules from the template for speed)
  await sandbox.commands.run(
    `cd "${PROJECT_ROOT}" && npm install 2>&1 | tail -5`,
    { timeoutMs: 120_000 }
  );

  // Start Vite dev server in the background (non-blocking)
  sandbox.commands
    .run(`cd "${PROJECT_ROOT}" && npm run dev 2>&1`, { timeoutMs: 600_000 })
    .catch(() => {
      // Intentionally ignored – server stays running
    });
}

/**
 * Run the ReAct-style LLM coding agent on a given prompt.
 * Streams tokens and tool call events to the provided callbacks.
 */
export async function runAgent(options: AgentRunOptions): Promise<void> {
  const { prompt, sandbox, openRouterApiKey, onToken, onToolCall, onFinish } =
    options;

  const framework = detectFramework(prompt);
  const tools = buildFileTools(sandbox);

  const openrouter = createOpenRouter({ apiKey: openRouterApiKey });

  const systemPrompt =
    framework === "next"
      ? `${SYSTEM_PROMPT}\n\nNote: The user is building a Next.js project. Adapt your file structure accordingly (use pages/ or app/ router, next.config.js, etc.).`
      : SYSTEM_PROMPT;

  const result = streamText({
    model: openrouter(MODEL_ID),
    system: systemPrompt,
    prompt,
    tools: {
      createFile: tools.createFile,
      updateFile: tools.updateFile,
      deleteFile: tools.deleteFile,
      readFile: tools.readFile,
    },
    maxSteps: 20,
  });

  for await (const chunk of result.fullStream) {
    if (chunk.type === "text-delta") {
      onToken?.(chunk.textDelta);
    } else if (chunk.type === "tool-call") {
      onToolCall?.(chunk.toolName, chunk.args);
    }
  }

  onFinish?.();
}
