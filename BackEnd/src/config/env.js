import crypto from "crypto";

// Load BackEnd/.env if present (Node >= 20.12). Real environment variables win.
try {
    process.loadEnvFile();
} catch {
    /* no .env file - rely on the process environment */
}

const isProd = process.env.NODE_ENV === "production";

const secret = (name) => {
    const value = process.env[name];
    if (value) return value;
    if (isProd) {
        throw new Error(`${name} must be set in production (see .env.example)`);
    }
    console.warn(`[env] ${name} not set - using a random per-process secret (tokens/sessions reset on restart)`);
    return crypto.randomBytes(48).toString("hex");
};

export const env = {
    isProd,
    port: Number(process.env.PORT) || 8000,
    jwtSecret: secret("JWT_SECRET"),
    sessionSecret: secret("SESSION_SECRET"),
    corsOrigin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
        : true,
    db: {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "gikgo_demo",
    },
};
