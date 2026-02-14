import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,          // allows HMR to work across network interfaces
        port: 5173,          // match the port you use in npm run dev
        strictPort: true,    // fail if port is taken
        hmr: {
            protocol: 'ws',    // WebSocket protocol
            host: 'localhost', // the host the browser connects to for HMR
            port: 5173         // same port as dev server
        }
    }
});
