import "./env-config.js";
import express, { Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes.js";
import { setupVite, serveStatic, log } from "./vite.js";
import session from "express-session";
import PgSession from "connect-pg-simple";
import { initializeTestData } from "./init-data.js";
import { createServer } from "http";
import { fileURLToPath } from 'url';
import path from 'path'; // Importa path para manejar rutas

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

/*
app.get('/api/test', (req, res) => {
  res.json({ status: 'ok', message: 'Server is working' });
});

// Endpoint temporal para probar la conexión a la base de datos
app.get('/api/test-db', async (_req, res) => {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }, // Si estás usando SSL
   });

  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    res.json({ status: 'ok', time: result.rows[0].now });
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ status: 'error', message: error.message });
    } else {
      res.status(500).json({ status: 'error', message: 'Unknown error occurred' });
    }
  }
});

app.get('/api/env-debug', (_req, res) => {
  res.json({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL ? "Cargada correctamente" : "No definida",
    SESSION_SECRET: process.env.SESSION_SECRET ? "Cargada correctamente" : "No definida",
    VITE_API_URL: process.env.VITE_API_URL ? "Cargada correctamente" : "No definida",
  });
});


//endpoint temporal para verificar variables env de railway
app.get('/api/env', (_req, res) => {
  res.json({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    VITE_API_URL: process.env.VITE_API_URL,
  });
});

*/

// Session middleware usando PostgreSQL
const PgStore = PgSession(session);
const isProduction = process.env.NODE_ENV === "production";

export const sessionStore = new PgStore({
  conString: process.env.DATABASE_URL,
  createTableIfMissing: true,
  poolOptions: {
    max: 2, // Reduced from 5 to prevent "too many clients" error
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  },
  ssl: { rejectUnauthorized: false },
} as any);

export const sessionSecret = process.env.SESSION_SECRET || "alanmath-secret-key";

if (isProduction && !process.env.SESSION_SECRET) {
  console.error("⚠️ [SECURITY] SESSION_SECRET no está configurado en producción. Define una clave secreta fuerte en .env.");
}

export const sessionMiddleware = session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProduction && process.env.COOKIE_SECURE !== "false" ? "auto" : false,
    sameSite: "lax",
    maxAge: 86400000, // 1 día
  },
  store: sessionStore,
});

if (isProduction) {
  app.set("trust proxy", 1); // trust first proxy
}

app.use(sessionMiddleware);

// Middleware de logging
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: any = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      const isSensitivePath =
        path.startsWith("/api/auth/") ||
        /^\/api\/teacher\/classrooms\/[^/]+\/bulk-students/.test(path);
      if (capturedJsonResponse && !isSensitivePath) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

import { db } from "./db.js";
import { sql } from "drizzle-orm";
import { storage } from "./storage.js";
import { syncDatabaseSequences } from "./sync-sequences.js";
import { startWeeklyReportScheduler } from "./weekly-report-service.js";
import { startSubscriptionExpiryScheduler } from "./subscription-service.js";

(async () => {
  try {
    await syncDatabaseSequences();
    await initializeTestData();
  } catch (error) {
    console.error("❌ [Error] Durante el arranque:", error);
  }

  registerRoutes(app);

  // Start automated Sunday 18:00 COT weekly parent report scheduler
  try {
    startWeeklyReportScheduler();
  } catch (err) {
    console.error("❌ [WeeklyReportScheduler] Failed to start:", err);
  }

  // Start automated subscription expiration scheduler (every 6h)
  try {
    startSubscriptionExpiryScheduler();
  } catch (err) {
    console.error("❌ [SubscriptionExpiryScheduler] Failed to start:", err);
  }

  const server = createServer(app);
  
  // Initialize Duel WebSocket Server
  import('./duel-server.js').then(({ DuelServer }) => {
    new DuelServer(server);
  });

  // Initialize Live Quiz WebSocket Server
  import('./live-quiz-server.js').then(({ LiveQuizServer }) => {
    new LiveQuizServer(server);
  });

  // Middleware para servir archivos estáticos en producción
  if (app.get("env") === "development") {
    await setupVite(app, server);
    server.listen(5000, 'localhost', () => {
      log(`serving on http://localhost:5000`);
    });
  } else {
    const clientPath = path.resolve(__dirname, "../client");
    app.use(express.static(clientPath)); // Sirve archivos estáticos desde dist/client

    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(clientPath, "index.html")); // Devuelve index.html para rutas no manejadas
    });

    server.listen(5000, () => {
      log(`Production server running on http://localhost:5000`);
    });
  }
})();