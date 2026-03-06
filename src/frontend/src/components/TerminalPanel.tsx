import React, { useEffect, useRef } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";

interface TerminalPanelProps {
  output: string[];
}

/**
 * TerminalPanel – renders real-time tool output using xterm.js.
 */
export function TerminalPanel({ output }: TerminalPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const lastOutputLenRef = useRef(0);

  // Initialize xterm once
  useEffect(() => {
    if (!containerRef.current || termRef.current) return;

    const term = new XTerm({
      theme: {
        background: "#0f0f10",
        foreground: "#e4e4e7",
        cursor: "#8b5cf6",
        selectionBackground: "#3f3f46",
        black: "#18181b",
        brightBlack: "#3f3f46",
        red: "#ef4444",
        brightRed: "#f87171",
        green: "#22c55e",
        brightGreen: "#4ade80",
        yellow: "#f59e0b",
        brightYellow: "#fbbf24",
        blue: "#3b82f6",
        brightBlue: "#60a5fa",
        magenta: "#8b5cf6",
        brightMagenta: "#a78bfa",
        cyan: "#06b6d4",
        brightCyan: "#22d3ee",
        white: "#e4e4e7",
        brightWhite: "#fafafa",
      },
      fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      fontSize: 12,
      lineHeight: 1.5,
      cursorBlink: true,
      cursorStyle: "bar",
      scrollback: 1000,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    term.writeln("\x1b[1;35m╭─────────────────────────────────╮\x1b[0m");
    term.writeln("\x1b[1;35m│  LovablePro · Agent Terminal    │\x1b[0m");
    term.writeln("\x1b[1;35m╰─────────────────────────────────╯\x1b[0m");
    term.writeln("");

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    const handleResize = () => fitAddon.fit();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      term.dispose();
      termRef.current = null;
    };
  }, []);

  // Write new output lines as they arrive
  useEffect(() => {
    const term = termRef.current;
    if (!term) return;

    const newLines = output.slice(lastOutputLenRef.current);
    for (const line of newLines) {
      const formatted = formatLine(line);
      term.writeln(formatted);
    }
    lastOutputLenRef.current = output.length;
  }, [output]);

  return (
    <div className="h-full bg-[#0f0f10] overflow-hidden">
      <div ref={containerRef} className="h-full" />
    </div>
  );
}

function formatLine(line: string): string {
  if (line.startsWith("[tool]")) {
    // Parse tool calls and colorize
    const toolMatch = line.match(/\[tool\] (\w+)\((.+)\)/s);
    if (toolMatch) {
      const [, toolName, args] = toolMatch;
      const argsObj = JSON.parse(args) as Record<string, unknown>;
      const argsStr = Object.entries(argsObj)
        .map(([k, v]) => `\x1b[36m${k}\x1b[0m=\x1b[33m${JSON.stringify(v).slice(0, 60)}\x1b[0m`)
        .join(", ");
      return `\x1b[2m${new Date().toLocaleTimeString()}\x1b[0m \x1b[35m⚡ ${toolName}\x1b[0m(${argsStr})`;
    }
  }
  return `\x1b[2m${new Date().toLocaleTimeString()}\x1b[0m ${line}`;
}
