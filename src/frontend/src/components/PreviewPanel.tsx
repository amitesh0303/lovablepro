import React from "react";

interface PreviewPanelProps {
  url: string | null;
  isLoading: boolean;
}

/**
 * PreviewPanel – renders the live Vite dev server in an iframe.
 * Shows a beautiful loading state while waiting for the first URL.
 */
export function PreviewPanel({ url, isLoading }: PreviewPanelProps) {
  if (!url) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#0f0f10] gap-6">
        {isLoading ? (
          <>
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-zinc-800" />
              <div className="absolute inset-0 w-16 h-16 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
            </div>
            <div className="text-center space-y-1.5">
              <p className="text-sm font-medium text-zinc-300">
                Spinning up sandbox…
              </p>
              <p className="text-xs text-zinc-600">
                Creating your dev environment
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-2xl bg-zinc-800/60 border border-zinc-700 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-zinc-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div className="text-center space-y-1.5">
              <p className="text-sm font-medium text-zinc-400">
                Preview will appear here
              </p>
              <p className="text-xs text-zinc-600 max-w-xs">
                Describe what you want to build in the chat and the live preview
                will load automatically.
              </p>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative h-full bg-[#0f0f10] flex flex-col">
      {/* Browser chrome */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-zinc-700" />
          <div className="w-3 h-3 rounded-full bg-zinc-700" />
          <div className="w-3 h-3 rounded-full bg-zinc-700" />
        </div>
        <div className="flex-1 flex items-center gap-2 bg-zinc-800/60 rounded-md px-3 py-1">
          <svg
            className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
          <span className="text-xs text-zinc-400 truncate flex-1">{url}</span>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
          title="Open in new tab"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>
      </div>

      {/* iframe */}
      <div className="flex-1 relative">
        {isLoading && (
          <div className="absolute inset-0 bg-[#0f0f10]/80 flex items-center justify-center z-10 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-sm text-zinc-400">
              <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
              Updating preview…
            </div>
          </div>
        )}
        <iframe
          src={url}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          title="App preview"
        />
      </div>
    </div>
  );
}
