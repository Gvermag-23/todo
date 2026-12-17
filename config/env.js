require("dotenv").config();

const env = {
    port: Number(process.env.PORT || 3000),
    mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET || "",
    nodeEnv: process.env.NODE_ENV || "development",
};

if (!env.mongoUri) {
    throw new Error("Missing MONGO_URI (or MONGODB_URI)");
}

if (!env.jwtSecret) {
    throw new Error("Missing JWT_SECRET");
}

if (env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
}

if (!Number.isInteger(env.port) || env.port <= 0) {
    throw new Error("PORT must be a positive integer");
}

module.exports = env;
