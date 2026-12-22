import { defineConfig } from 'vite';

import react from '@vitejs/plugin-react-swc';

// Served on its own origin (e.g. https://email-editor.example.com) and embedded by PropCRM in an iframe.
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
});
