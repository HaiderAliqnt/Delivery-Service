import http from "http";
import { env } from "./config/env.js";
import { checkConnection } from "./DB/index.js";
import { createApp } from "./app.js";
import { initRealtime } from "./realtime/index.js";
import { createUserTable } from "./models/user.model.js";
import { createBatchTable } from "./models/batch.models.js";
import { createOrdersTable } from "./models/order.models.js";
import { createProductTables, seedProducts } from "./models/product.model.js";
import { createRatingTable } from "./models/rating.model.js";
import { createDelivererAvailabilityTable } from "./models/deliverer.models.js";

// TABLE CREATION - order matters: users -> batch -> orders -> rating
const setupDatabase = async () => {
    await checkConnection();
    await createUserTable();
    await createBatchTable();           // orders.batch_id references batch
    await createOrdersTable();
    await createProductTables();
    await seedProducts();
    await createRatingTable();
    await createDelivererAvailabilityTable();
    console.log("Database ready");
};

const start = async () => {
    try {
        await setupDatabase();
    } catch (err) {
        console.error("Database setup failed:", err.message);
        process.exit(1);
    }

    const app = createApp();
    const server = http.createServer(app);
    initRealtime(server);

    server.listen(env.port, "0.0.0.0", () => {
        console.log(`Server running on port ${env.port}`);
    });
};

start();
