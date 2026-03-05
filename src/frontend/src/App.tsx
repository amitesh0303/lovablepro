import React, { useState, useEffect } from "react";
import { ChatPanel } from "./components/ChatPanel";
import { PreviewPanel } from "./components/PreviewPanel";
import { TerminalPanel } from "./components/TerminalPanel";
import { CodePanel } from "./components/CodePanel";
import { TabBar, RightPanelContent, type TabId } from "./components/TabBar";
import { useChat } from "./hooks/useChat";
import { useFiles } from "./hooks/useFiles";

/**
 * App – root layout: chat panel on the left, tabbed preview/terminal/code on the right.
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("preview");

  const {
    messages,
    isLoading,
    previewUrl,
    sessionId,
    terminalOutput,
    error,
    sendPrompt,
    clearSession,
  } = useChat();

  const {
    files,
    selectedFile,
    fileContent,
    loadingFiles,
    loadingContent,
    fetchFiles,
    selectFile,
  } = useFiles(sessionId);

  // Auto-switch to preview when URL arrives
  useEffect(() => {
    if (previewUrl) setActiveTab("preview");
  }, [previewUrl]);

  // Auto-switch to terminal when tools fire
  useEffect(() => {
    if (terminalOutput.length > 0 && activeTab === "preview") {
      // Don't auto-switch away from preview; just let user see the live update
    }
  }, [terminalOutput, activeTab]);

  // Refresh file tree when session changes
  useEffect(() => {
    if (sessionId) {
      fetchFiles();
    }
  }, [sessionId, fetchFiles]);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === "code" && sessionId) {
      fetchFiles();
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0f0f10]">
      {/* Left panel – chat */}
      <div className="w-[340px] flex-shrink-0 border-r border-zinc-800 flex flex-col">
        <ChatPanel
          messages={messages}
          isLoading={isLoading}
          error={error}
          onSendPrompt={sendPrompt}
          onClearSession={clearSession}
        />
      </div>

      {/* Right panel – tabbed preview / terminal / code */}
      <div className="flex-1 flex flex-col min-w-0">
        <TabBar
          activeTab={activeTab}
          onChange={handleTabChange}
          hasPreview={!!previewUrl}
        />

        <RightPanelContent activeTab={activeTab}>
          {activeTab === "preview" && (
            <PreviewPanel url={previewUrl} isLoading={isLoading} />
          )}
          {activeTab === "terminal" && (
            <TerminalPanel output={terminalOutput} />
          )}
          {activeTab === "code" && (
            <CodePanel
              files={files}
              selectedFile={selectedFile}
              fileContent={fileContent}
              loadingFiles={loadingFiles}
              loadingContent={loadingContent}
              sessionId={sessionId}
              onSelectFile={selectFile}
              onRefreshFiles={fetchFiles}
            />
          )}
        </RightPanelContent>
      </div>
    </div>
  );
}
