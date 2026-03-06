import React from "react";
import CodeMirror from "@uiw/react-codemirror";
import { vscodeDark } from "@uiw/codemirror-theme-vscode";
import { javascript } from "@codemirror/lang-javascript";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { json } from "@codemirror/lang-json";
import { EditorView } from "@codemirror/view";
import type { FileNode } from "../hooks/useFiles";

interface CodePanelProps {
  files: FileNode[];
  selectedFile: FileNode | null;
  fileContent: string;
  loadingFiles: boolean;
  loadingContent: boolean;
  sessionId: string | null;
  onSelectFile: (file: FileNode) => void;
  onRefreshFiles: () => void;
}

function getExtension(language: string) {
  switch (language) {
    case "typescript":
    case "tsx":
    case "javascript":
    case "jsx":
      return javascript({ typescript: true, jsx: true });
    case "css":
      return css();
    case "html":
      return html();
    case "json":
      return json();
    default:
      return javascript();
  }
}

/**
 * CodePanel – file tree on the left, read-only CodeMirror editor on the right.
 */
export function CodePanel({
  files,
  selectedFile,
  fileContent,
  loadingFiles,
  loadingContent,
  sessionId,
  onSelectFile,
  onRefreshFiles,
}: CodePanelProps) {
  return (
    <div className="flex h-full bg-[#0f0f10]">
      {/* File tree */}
      <div className="w-48 flex-shrink-0 border-r border-zinc-800 flex flex-col">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-800">
          <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
            Files
          </span>
          <button
            onClick={onRefreshFiles}
            disabled={!sessionId || loadingFiles}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors disabled:opacity-30"
            title="Refresh file tree"
          >
            <svg
              className={`w-3.5 h-3.5 ${loadingFiles ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {!sessionId ? (
            <p className="px-3 py-4 text-xs text-zinc-600 text-center">
              Start a session to browse files
            </p>
          ) : files.length === 0 ? (
            <p className="px-3 py-4 text-xs text-zinc-600 text-center">
              {loadingFiles ? "Loading…" : "No files yet"}
            </p>
          ) : (
            files.map((file) => (
              <button
                key={file.path}
                onClick={() => onSelectFile(file)}
                className={`w-full text-left px-3 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${
                  selectedFile?.path === file.path
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                }`}
              >
                <FileIcon name={file.name} />
                <span className="truncate">{file.name}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {selectedFile ? (
          <>
            {/* Tab bar */}
            <div className="flex items-center gap-0 px-2 py-1.5 border-b border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-zinc-800 text-zinc-300 text-xs">
                <FileIcon name={selectedFile.name} />
                <span>{selectedFile.name}</span>
              </div>
              <div className="ml-auto text-xs text-zinc-600 px-2">
                read-only
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              {loadingContent ? (
                <div className="flex items-center justify-center h-full text-zinc-600 text-sm">
                  Loading…
                </div>
              ) : (
                <CodeMirror
                  value={fileContent}
                  theme={vscodeDark}
                  extensions={[
                    getExtension(selectedFile.language),
                    EditorView.editable.of(false),
                    EditorView.lineWrapping,
                  ]}
                  basicSetup={{
                    lineNumbers: true,
                    foldGutter: true,
                    highlightActiveLine: false,
                    autocompletion: false,
                  }}
                  style={{ height: "100%" }}
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3">
            <svg
              className="w-10 h-10 text-zinc-700"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p className="text-sm text-zinc-600">Select a file to view it</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const colors: Record<string, string> = {
    tsx: "text-blue-400",
    ts: "text-blue-500",
    jsx: "text-yellow-400",
    js: "text-yellow-500",
    css: "text-pink-400",
    html: "text-orange-400",
    json: "text-green-400",
    md: "text-zinc-400",
  };
  const color = colors[ext] ?? "text-zinc-500";

  return (
    <svg
      className={`w-3 h-3 flex-shrink-0 ${color}`}
      fill="currentColor"
      viewBox="0 0 20 20"
    >
      <path
        fillRule="evenodd"
        d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
        clipRule="evenodd"
      />
    </svg>
  );
}
