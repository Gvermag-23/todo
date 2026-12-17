const app = require("./app");
const env = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");

connectDB()
    .then(() => {
        const server = app.listen(env.port, () => {
            console.log(`Server running on http://localhost:${env.port}`);
        });

        async function shutdown(signal) {
            console.log(`${signal} received`);
            server.close(async () => {
                try {
                    await disconnectDB();
                    process.exit(0);
                } catch (err) {
                    console.error(err);
                    process.exit(1);
                }
            });
            setTimeout(() => {
                console.error("Forced shutdown after timeout");
                process.exit(1);
            }, 10000).unref();
        }

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));
    })
    .catch((err) => {
        console.error("DB connection failed:", err.message);
        process.exit(1);
    });
