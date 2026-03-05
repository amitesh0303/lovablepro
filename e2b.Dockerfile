# e2b sandbox template for LovablePro
# Base image: e2b's code-interpreter (Debian-based, Node.js pre-installed)
FROM e2bdev/code-interpreter:latest

WORKDIR /home/user

# Install Node.js LTS (via nvm, or use pre-installed version)
# e2b/code-interpreter already ships with Node 20; verify and install extras
RUN node --version && npm --version

# Install global tools
RUN npm install -g typescript@5.3.3

# Create the project scaffold directory
RUN mkdir -p /home/user/project

# Copy and install a base Vite + React + Tailwind project
# (This is the starting scaffold – the LLM agent will overwrite individual files)
WORKDIR /home/user/project

# Write package.json for the sandbox project
RUN cat > package.json << 'EOF'
{
  "name": "sandbox-project",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 0.0.0.0 --port 5173",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.40",
    "tailwindcss": "^3.4.7",
    "typescript": "^5.3.3",
    "vite": "^5.4.0"
  }
}
EOF

# Pre-install dependencies so sandbox startup is fast
RUN npm install

# Reset workdir
WORKDIR /home/user
