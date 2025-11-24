import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev proxy: forward API, uploads and socket.io requests to backend
// This allows the frontend to call `/api/*` without setting VITE_API_URL.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy REST API calls
      '^/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      // Serve uploaded files from backend
      '^/uploads': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      // Socket.io websocket endpoint
      '^/socket.io': {
        target: 'ws://127.0.0.1:4000',
        ws: true,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
