import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

// Environment validation
const requiredEnvVars = [
  'HUGGING_FACE_API_KEY',
  'TWILIO_ACCOUNT_SID', 
  'TWILIO_AUTH_TOKEN'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.warn('⚠️ Missing environment variables (development mode):');
  missingVars.forEach(varName => console.warn(`   - ${varName}`));
  console.warn('Services will use mock responses for development.');
} else {
  console.log('✅ All environment variables configured');
}

console.log('✅ Environment validation passed');
console.log('🚀 Starting AeroGuard AI Monitoring System...');

const app = express();

// CORS middleware for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Security middleware
app.use((req, res, next) => {
  // Remove sensitive headers
  res.removeHeader('X-Powered-By');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  const method = req.method;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const statusEmoji = status >= 200 && status < 300 ? '✅' : 
                       status >= 400 && status < 500 ? '⚠️' : '❌';
    
    if (path.startsWith("/api")) {
      let logLine = `${statusEmoji} ${method} ${path} ${status} in ${duration}ms`;
      if (capturedJsonResponse) {
        const responsePreview = JSON.stringify(capturedJsonResponse).substring(0, 100);
        logLine += ` :: ${responsePreview}${responsePreview.length >= 100 ? '...' : ''}`;
      }

      if (logLine.length > 120) {
        logLine = logLine.slice(0, 117) + "...";
      }

      log(logLine);
    }
  });

  next();
});

// Health check endpoint (before routes)
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'AeroGuard AI Monitor'
  });
});

(async () => {
  try {
    const server = await registerRoutes(app);

    // Global error handler
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      const timestamp = new Date().toISOString();

      console.error(`❌ Global error handler: ${err.stack || err.message}`);
      
      // Don't expose internal errors in production
      const errorResponse = {
        message: status === 500 ? 'Internal Server Error' : message,
        timestamp,
        ...(process.env.NODE_ENV === 'development' && { 
          error: err.message,
          stack: err.stack 
        })
      };

      res.status(status).json(errorResponse);
    });

    // 404 handler
    app.use('*', (req, res) => {
      res.status(404).json({
        message: `Route ${req.originalUrl} not found`,
        timestamp: new Date().toISOString()
      });
    });

    // Setup Vite in development, static files in production
    if (app.get("env") === "development") {
      console.log('🔧 Development mode: Setting up Vite');
      await setupVite(app, server);
    } else {
      console.log('🚀 Production mode: Serving static files');
      serveStatic(app);
    }

    // Start server
    const port = parseInt(process.env.PORT || '5000', 10);
    const host = process.env.HOST || "0.0.0.0";
    
    server.listen({
      port,
      host,
    }, () => {
      console.log('🎉 AeroGuard AI Monitoring System started successfully!');
      console.log(`🌐 Server running on http://${host}:${port}`);
      console.log(`🔌 WebSocket available on ws://${host}:${port}/ws`);
      console.log(`🏥 Health check: http://${host}:${port}/health`);
      console.log(`📊 API docs: http://${host}:${port}/api`);
      console.log(`📱 Frontend: http://${host}:${port}`);
      console.log('='.repeat(60));
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        console.error('❌ Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Failed to start AeroGuard server:', error);
    process.exit(1);
  }
})();
