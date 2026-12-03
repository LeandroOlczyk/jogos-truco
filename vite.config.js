import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Dentro do Dev Container, escutar só em "localhost" (IPv6 ::1) impede o
    // VS Code de repassar a porta. `true` = escutar em todos os endereços.
    host: true,
    port: 5173,
    // Se a 5173 estiver ocupada, falha em vez de trocar de porta sem avisar.
    strictPort: true,
    // Nesta pasta montada do WSL/Docker o sistema nem sempre avisa o Vite que um arquivo
    // mudou, e ele continua servindo a versão antiga. Com polling, o Vite confere os
    // arquivos sozinho a cada 300 ms.
    watch: {
      usePolling: true,
      interval: 300,
    },
  },
});
