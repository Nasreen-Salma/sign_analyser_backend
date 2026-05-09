import express from 'express';
import { createServer as createViteServer } from 'vite';
import { spawn } from 'child_process';
import path from 'path';
import { createProxyMiddleware } from 'http-proxy-middleware';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 1. Start the Python API (FastAPI) on port 3001
  console.log('Starting Python backend...');
  const pythonProcess = spawn('python3', ['-m', 'uvicorn', 'app:app', '--port', '3001', '--host', '127.0.0.1'], {
    stdio: 'inherit'
  });

  pythonProcess.on('error', (err) => {
    console.error('Failed to start Python backend. Make sure python3 and uvicorn are installed.', err);
  });

  // Proxy API requests to the Python backend
  app.use(['/predict', '/health'], createProxyMiddleware({ 
    target: 'http://127.0.0.1:3001',
    changeOrigin: true,
    onProxyReq: (proxyReq, req, res) => {
      // Small delay might be needed for startup, but usually uvicorn is fast
    }
  }));

  // 2. Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    // Use vite's connect instance as middleware
    app.use(vite.middlewares);
  } else {
    // Production serving from dist/
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Main server running on http://localhost:${PORT}`);
    console.log(`Check health at http://localhost:${PORT}/health (proxied to Python)`);
  });

  // Cleanup on exit
  process.on('SIGINT', () => {
    pythonProcess.kill();
    process.exit();
  });
}

startServer();
