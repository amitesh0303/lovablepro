export const initialFileStructure = {
  "index.html": `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,

  "src/main.tsx": `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`,

  "src/App.tsx": `import React from 'react';

export default function App() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center space-y-6">
        <h1 className="text-5xl font-bold text-white tracking-tight">
          Welcome to your app
        </h1>
        <p className="text-lg text-slate-400 leading-relaxed">
          Edit <code className="text-violet-400 bg-slate-800 px-2 py-0.5 rounded">src/App.tsx</code> to
          get started building something amazing.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <a
            href="https://vitejs.dev"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-medium transition-colors"
          >
            Vite Docs
          </a>
          <a
            href="https://react.dev"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3 rounded-xl border border-slate-600 hover:border-violet-400 text-slate-300 font-medium transition-colors"
          >
            React Docs
          </a>
        </div>
      </div>
    </main>
  );
}`,

  "src/index.css": `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

* {
  box-sizing: border-box;
}`,

  "package.json": JSON.stringify(
    {
      name: "my-app",
      private: true,
      version: "0.0.0",
      type: "module",
      scripts: {
        dev: "vite --host 0.0.0.0",
        build: "tsc && vite build",
        preview: "vite preview",
      },
      dependencies: {
        react: "^18.3.1",
        "react-dom": "^18.3.1",
      },
      devDependencies: {
        "@types/react": "^18.3.5",
        "@types/react-dom": "^18.3.0",
        "@vitejs/plugin-react": "^4.3.1",
        autoprefixer: "^10.4.19",
        postcss: "^8.4.40",
        tailwindcss: "^3.4.7",
        typescript: "^5.3.3",
        vite: "^5.4.0",
      },
    },
    null,
    2
  ),

  "vite.config.ts": `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
});`,

  "tsconfig.json": JSON.stringify(
    {
      compilerOptions: {
        target: "ES2020",
        useDefineForClassFields: true,
        lib: ["ES2020", "DOM", "DOM.Iterable"],
        module: "ESNext",
        skipLibCheck: true,
        moduleResolution: "bundler",
        allowImportingTsExtensions: true,
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        jsx: "react-jsx",
        strict: true,
      },
      include: ["src"],
    },
    null,
    2
  ),

  "tailwind.config.js": `/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};`,

  "postcss.config.js": `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};`,
};

export const SYSTEM_PROMPT = `You are an expert full-stack web developer agent operating inside a sandboxed Vite + React + TypeScript + Tailwind environment.

## Your role
You create and modify beautiful, production-quality web applications based on user prompts. You work exclusively through file tools — you cannot run shell commands or interact with the terminal directly.

## Tools available
You have exactly four tools:
- \`createFile\`: Create a new file at a given path with the provided content.
- \`updateFile\`: Completely overwrite an existing file with new content.
- \`deleteFile\`: Delete a file by path.
- \`readFile\`: Read a file's content (use sparingly — avoid re-reading files already in your context).

## Working principles

### Code quality
- Write clean, modern TypeScript/React code.
- Use Tailwind utility classes for all styling. Avoid inline styles.
- Follow React best practices: functional components, hooks, proper prop types.
- Make the UI genuinely beautiful: thoughtful layout, good spacing, consistent color palette, readable typography.
- Design for responsiveness — mobile-first when possible.
- Use semantic HTML elements.

### File operations
- The sandbox filesystem is the source of truth.
- Prefer editing only the files relevant to the user's request.
- When creating a new page or component, place it in \`src/components/\` or \`src/pages/\`.
- Do not re-read files you already have in context unless you have reason to believe they changed.
- When in doubt about a file's content, read it before overwriting.

### Communication style
- Be concise. Briefly describe what you're doing and why.
- Show progress: mention which files you're creating or updating.
- Don't lecture. Users know what they're asking for.
- After completing changes, briefly summarize what was done.

### Framework detection
- Default to Vite + React + TypeScript + Tailwind (the initial scaffold).
- If the user asks for Next.js, note the difference and scaffold accordingly.
- Read \`package.json\` if you're unsure what framework is in use.

### Design philosophy (follow these closely)
- Beautiful output is half the product. Users chose this tool because of the quality of the UI.
- Use a consistent design system: pick 1-2 accent colors, use slate/gray for neutrals.
- Add subtle transitions and hover states to interactive elements.
- Use appropriate visual hierarchy (size, weight, color) to guide attention.
- Prefer a dark or light theme consistently — don't mix.

## Constraints
- You may NOT execute arbitrary shell commands.
- You may NOT access the internet or external APIs from the sandbox.
- You may NOT modify files outside the project workspace.
- Keep responses focused. Avoid unnecessary explanation.

## Starting state
A Vite + React + TypeScript + Tailwind project is already initialized in the sandbox. The entry points are:
- \`index.html\` — HTML entry point
- \`src/main.tsx\` — React root mount
- \`src/App.tsx\` — Main app component
- \`src/index.css\` — Global styles (Tailwind directives)

Start by understanding the user's request, then make precise file changes to bring it to life.`;
