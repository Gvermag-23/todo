const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const todoRoutes = require("./routes/todoRoutes");
const { notFound, errorHandler } = require("./middleware/error");
const { ensureDb } = require("./config/db");

const app = express();

app.set("trust proxy", 1);
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());

app.get("/healthz", (_req, res) => {
    res.json({ ok: true });
});

app.get("/readyz", async (_req, res) => {
    try {
        await ensureDb();
        const ready = mongoose.connection.readyState === 1;
        res.status(ready ? 200 : 503).json({ ok: ready });
    } catch (_err) {
        res.status(503).json({ ok: false });
    }
});

app.use("/api", async (_req, _res, next) => {
    try {
        await ensureDb();
        next();
    } catch (err) {
        next(err);
    }
});

app.use("/api", authRoutes);
app.use("/api/todos", todoRoutes);

const publicDir = path.join(__dirname, "public");

app.get(["/", "/index.html"], (_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
});

app.get("/styles.css", (_req, res) => {
    res.sendFile(path.join(publicDir, "styles.css"));
});

app.get("/script.js", (_req, res) => {
    res.sendFile(path.join(publicDir, "script.js"));
});

app.use(
    "/To-Do-Img",
    express.static(path.join(publicDir, "To-Do-Img"), {
        index: false,
        dotfiles: "ignore",
    })
);

app.use("/api", notFound);
app.use(errorHandler);

module.exports = app;
