import pkg from "pg";
import { env } from "../config/env.js";

const { Pool } = pkg;

const pool = new Pool({
    ...env.db,
    idleTimeoutMillis: 30000
});

pool.on("error", (err) => console.error("Unexpected DB pool error:", err.message));

export const checkConnection = async () => {
    const res = await pool.query("SELECT NOW()");
    console.log("DB connected:", res.rows[0]);
};

export { pool };
