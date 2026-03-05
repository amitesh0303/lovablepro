import { useState, useCallback } from "react";

export interface FileNode {
  path: string;
  name: string;
  language: string;
}

function detectLanguage(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "typescript",
    tsx: "tsx",
    js: "javascript",
    jsx: "jsx",
    css: "css",
    html: "html",
    json: "json",
    md: "markdown",
    sh: "shell",
    dockerfile: "dockerfile",
  };
  return map[ext] ?? "text";
}

export function useFiles(sessionId: string | null) {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);

  const fetchFiles = useCallback(async () => {
    if (!sessionId) return;
    setLoadingFiles(true);
    try {
      const res = await fetch(`/files?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { files: string[] };
      setFiles(
        data.files.map((path) => ({
          path,
          name: path.split("/").pop() ?? path,
          language: detectLanguage(path),
        }))
      );
    } finally {
      setLoadingFiles(false);
    }
  }, [sessionId]);

  const selectFile = useCallback(
    async (file: FileNode) => {
      if (!sessionId) return;
      setSelectedFile(file);
      setLoadingContent(true);
      try {
        const res = await fetch(
          `/file?sessionId=${encodeURIComponent(sessionId)}&path=${encodeURIComponent(file.path)}`
        );
        if (!res.ok) {
          setFileContent("// Error loading file");
          return;
        }
        const data = (await res.json()) as { content: string };
        setFileContent(data.content);
      } finally {
        setLoadingContent(false);
      }
    },
    [sessionId]
  );

  return {
    files,
    selectedFile,
    fileContent,
    loadingFiles,
    loadingContent,
    fetchFiles,
    selectFile,
  };
}
