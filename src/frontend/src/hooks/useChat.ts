import { useState, useCallback, useRef } from "react";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  toolCalls?: Array<{ toolName: string; args: unknown }>;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  previewUrl: string | null;
  sessionId: string | null;
  terminalOutput: string[];
  error: string | null;
}

export function useChat() {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isLoading: false,
    previewUrl: null,
    sessionId: null,
    terminalOutput: [],
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  const addTerminalLine = (line: string) => {
    setState((prev) => ({
      ...prev,
      terminalOutput: [...prev.terminalOutput, line],
    }));
  };

  const sendPrompt = useCallback(
    async (prompt: string) => {
      if (!prompt.trim()) return;

      // Abort any existing request
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      const userMessage: Message = {
        id: `msg-${Date.now()}`,
        role: "user",
        content: prompt,
        timestamp: new Date(),
      };

      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, userMessage],
        isLoading: true,
        error: null,
      }));

      const assistantMessageId = `msg-${Date.now()}-assistant`;
      let assistantContent = "";
      const toolCalls: Array<{ toolName: string; args: unknown }> = [];

      // Add empty assistant message that we'll stream into
      setState((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: assistantMessageId,
            role: "assistant",
            content: "",
            timestamp: new Date(),
            toolCalls: [],
          },
        ],
      }));

      try {
        const response = await fetch("/prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            sessionId: state.sessionId,
          }),
          signal: abortRef.current.signal,
        });

        if (!response.ok) {
          const errorData = (await response.json()) as { error?: string };
          throw new Error(errorData.error ?? `HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              continue; // Next line will have the data
            }
            if (line.startsWith("data: ")) {
              try {
                const raw = line.slice(6).trim();
                if (!raw) continue;
                const event = JSON.parse(raw) as Record<string, unknown>;

                if (typeof event.url === "string") {
                  // preview event
                  setState((prev) => ({
                    ...prev,
                    previewUrl: event.url as string,
                    sessionId: (event.sessionId as string) ?? prev.sessionId,
                  }));
                } else if (typeof event.text === "string") {
                  // token event
                  assistantContent += event.text;
                  setState((prev) => ({
                    ...prev,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessageId
                        ? { ...m, content: assistantContent }
                        : m
                    ),
                  }));
                } else if (typeof event.toolName === "string") {
                  // tool event
                  const toolCall = {
                    toolName: event.toolName as string,
                    args: event.args,
                  };
                  toolCalls.push(toolCall);
                  addTerminalLine(
                    `[tool] ${event.toolName}(${JSON.stringify(event.args)})`
                  );
                  setState((prev) => ({
                    ...prev,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessageId
                        ? { ...m, toolCalls: [...toolCalls] }
                        : m
                    ),
                  }));
                } else if (typeof event.message === "string") {
                  // error event
                  throw new Error(event.message as string);
                }
              } catch (parseErr) {
                // Skip malformed SSE lines
              }
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        const errorMsg =
          err instanceof Error ? err.message : "An unknown error occurred";
        setState((prev) => ({
          ...prev,
          error: errorMsg,
          messages: prev.messages.map((m) =>
            m.id === assistantMessageId
              ? { ...m, content: prev.messages.find((x) => x.id === assistantMessageId)?.content ?? errorMsg }
              : m
          ),
        }));
      } finally {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [state.sessionId]
  );

  const clearSession = useCallback(() => {
    abortRef.current?.abort();
    setState({
      messages: [],
      isLoading: false,
      previewUrl: null,
      sessionId: null,
      terminalOutput: [],
      error: null,
    });
  }, []);

  return {
    ...state,
    sendPrompt,
    clearSession,
  };
}
