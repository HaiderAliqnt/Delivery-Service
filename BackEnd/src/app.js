import express from "express";
import cors from "cors";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { pool } from "./DB/index.js";
import { env } from "./config/env.js";
import userRouter from "./routes/user.routes.js";
import orderRouter from "./routes/orders.routes.js";
import Batchrouter from "./routes/batch.routes.js";
import rateRouter from "./routes/rating.routes.js";
import delivererRouter from "./routes/deliverer.routes.js";

// Builds the Express app (no listening, no DB setup) so it can be tested
// and so routes are always registered before the server starts accepting traffic.
export const createApp = ({ withSession = true } = {}) => {
    const app = express();

    app.use(cors({ origin: env.corsOrigin }));
    app.use(express.json());

    if (withSession) {
        const PgSession = pgSession(session);
        app.use(session({
            store: new PgSession({ pool, tableName: "session", createTableIfMissing: true }),
            secret: env.sessionSecret,
            resave: false,
            saveUninitialized: false,
            cookie: { secure: env.isProd, httpOnly: true, sameSite: "lax" }
        }));
    }

    app.get("/health", (req, res) => res.json({ ok: true }));

    app.use("/user", userRouter);
    app.use("/order", orderRouter);
    app.use("/batches", Batchrouter);
    app.use("/rate", rateRouter);
    app.use("/deliverer", delivererRouter);

    app.use((req, res) => res.status(404).json({ success: false, message: "Not found" }));
    // eslint-disable-next-line no-unused-vars
    app.use((err, req, res, next) => {
        if (err.type === "entity.parse.failed") {
            return res.status(400).json({ success: false, message: "Invalid JSON body" });
        }
        console.error(err);
        res.status(500).json({ success: false, message: "Internal server error" });
    });

    return app;
};

export default createApp;
