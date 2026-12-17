const mongoose = require("mongoose");
const env = require("./env");

let connectionPromise;

async function ensureDb() {
    if (mongoose.connection.readyState === 1) {
        return;
    }
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(env.mongoUri).catch((err) => {
            connectionPromise = null;
            throw err;
        });
    }
    await connectionPromise;
}

async function connectDB() {
    await ensureDb();
    console.log("MongoDB connected");
}

async function disconnectDB() {
    if (mongoose.connection.readyState === 0) {
        return;
    }
    await mongoose.disconnect();
    connectionPromise = null;
    console.log("MongoDB disconnected");
}

module.exports = { ensureDb, connectDB, disconnectDB };
