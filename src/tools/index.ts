import { tool } from "ai";
import { z } from "zod";
import type { Sandbox } from "@e2b/code-interpreter";

const PROJECT_ROOT = "/home/user/project";

/**
 * Resolve a relative path to an absolute sandbox path anchored
 * inside PROJECT_ROOT to prevent path traversal.
 */
function resolveSandboxPath(location: string): string {
  const normalized = location.replace(/^\/+/, "");
  return `${PROJECT_ROOT}/${normalized}`;
}

/**
 * Build the four file-system tools wired to a live e2b sandbox.
 * The LLM calls these to create, read, update and delete project files.
 */
export function buildFileTools(sandbox: Sandbox) {
  const createFile = tool({
    description:
      "Create a new file at the given location with the provided content. " +
      "Parent directories are created automatically.",
    parameters: z.object({
      location: z
        .string()
        .describe("File path relative to the project root, e.g. src/App.tsx"),
      content: z.string().describe("Full content to write to the file"),
    }),
    execute: async ({ location, content }) => {
      const fullPath = resolveSandboxPath(location);
      const dir = fullPath.substring(0, fullPath.lastIndexOf("/"));
      await sandbox.commands.run(`mkdir -p "${dir}"`);
      await sandbox.files.write(fullPath, content);
      return { success: true, location, message: `Created ${location}` };
    },
  });

  const updateFile = tool({
    description:
      "Overwrite an existing file at the given location with new content.",
    parameters: z.object({
      location: z
        .string()
        .describe("File path relative to the project root, e.g. src/App.tsx"),
      content: z.string().describe("New full content to write to the file"),
    }),
    execute: async ({ location, content }) => {
      const fullPath = resolveSandboxPath(location);
      await sandbox.files.write(fullPath, content);
      return { success: true, location, message: `Updated ${location}` };
    },
  });

  const deleteFile = tool({
    description: "Delete a file at the given location if it exists.",
    parameters: z.object({
      location: z
        .string()
        .describe("File path relative to the project root, e.g. src/App.tsx"),
    }),
    execute: async ({ location }) => {
      const fullPath = resolveSandboxPath(location);
      await sandbox.commands.run(`rm -f "${fullPath}"`);
      return { success: true, location, message: `Deleted ${location}` };
    },
  });

  const readFile = tool({
    description:
      "Read and return the contents of a file. " +
      "Avoid re-reading files already in your context.",
    parameters: z.object({
      location: z
        .string()
        .describe("File path relative to the project root, e.g. src/App.tsx"),
    }),
    execute: async ({ location }) => {
      const fullPath = resolveSandboxPath(location);
      try {
        const content = await sandbox.files.read(fullPath);
        return { success: true, location, content };
      } catch {
        return {
          success: false,
          location,
          content: "",
          message: `File not found: ${location}`,
        };
      }
    },
  });

  return { createFile, updateFile, deleteFile, readFile };
}
