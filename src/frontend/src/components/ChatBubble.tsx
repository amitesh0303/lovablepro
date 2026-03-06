import React from "react";
import { clsx } from "clsx";
import type { Message } from "../hooks/useChat";

interface ChatBubbleProps {
  message: Message;
}

/**
 * ChatBubble – renders a single chat message (user or assistant).
 */
export function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={clsx(
        "flex gap-3 animate-slide-up",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={clsx(
          "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold mt-0.5",
          isUser
            ? "bg-brand-600 text-white"
            : "bg-zinc-700 text-zinc-300"
        )}
      >
        {isUser ? "U" : "AI"}
      </div>

      <div
        className={clsx(
          "flex flex-col gap-1.5 max-w-[85%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        {/* Message bubble */}
        <div
          className={clsx(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-brand-600 text-white rounded-tr-sm"
              : "bg-zinc-800 text-zinc-100 rounded-tl-sm border border-zinc-700"
          )}
        >
          {message.content || (
            <span className="flex items-center gap-1.5 text-zinc-500">
              <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-bounce [animation-delay:300ms]" />
            </span>
          )}
        </div>

        {/* Tool calls badge */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {message.toolCalls.map((tc, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                {tc.toolName}
              </span>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <span className="text-xs text-zinc-600">
          {message.timestamp.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
    </div>
  );
}
