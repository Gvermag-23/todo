require("dotenv").config();
const mongoose = require("mongoose");
const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const connectDB = require("./db");
const User = require("./models/User");
const Todo = require("./models/Todo");
const auth = require("./middleware/auth");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "";

if (JWT_SECRET.length < 32) {
    console.error("JWT_SECRET must be at least 32 characters. Set it in .env.");
    process.exit(1);
}

app.use(express.json());
app.use(cookieParser());

function makeToken(user) {
    return jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: "7d" });
}

function setTokenCookie(res, token) {
    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
}

app.post("/api/signup", async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: "Username and password are required" });
        }
        if (password.length < 4) {
            return res.status(400).json({ message: "Password must be at least 4 characters" });
        }
        const existing = await User.findOne({ username: username.trim() });
        if (existing) {
            return res.status(400).json({ message: "Username already taken" });
        }
        const hashed = await bcrypt.hash(password, 10);
        const user = await User.create({ username: username.trim(), password: hashed });
        const token = makeToken(user);
        setTokenCookie(res, token);
        res.json({ username: user.username });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: "Username and password are required" });
        }
        const user = await User.findOne({ username: username.trim() });
        if (!user) {
            return res.status(400).json({ message: "Invalid username or password" });
        }
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) {
            return res.status(400).json({ message: "Invalid username or password" });
        }
        const token = makeToken(user);
        setTokenCookie(res, token);
        res.json({ username: user.username });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/api/logout", (req, res) => {
    res.clearCookie("token");
    res.json({ message: "Logged out" });
});

app.get("/api/me", auth, (req, res) => {
    res.json({ username: req.user.username });
});

function todoDto(todo) {
    return {
        id: todo._id.toString(),
        text: todo.text,
        completed: todo.completed,
        createdAt: todo.createdAt
    };
}

async function findOwnedTodo(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400).json({ message: "Invalid task id" });
        return null;
    }
    const todo = await Todo.findOne({ _id: req.params.id, userId: req.user.id });
    if (!todo) {
        res.status(404).json({ message: "Task not found" });
        return null;
    }
    return todo;
}

app.get("/api/todos", auth, async (req, res) => {
    try {
        const todos = await Todo.find({ userId: req.user.id }).sort({ createdAt: 1 });
        res.json(todos.map(todoDto));
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.post("/api/todos", auth, async (req, res) => {
    try {
        const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
        if (!text) {
            return res.status(400).json({ message: "Task cannot be empty" });
        }
        if (text.length > 200) {
            return res.status(400).json({ message: "Task is too long" });
        }
        const todo = await Todo.create({ userId: req.user.id, text });
        res.status(201).json(todoDto(todo));
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.put("/api/todos/:id", auth, async (req, res) => {
    try {
        if (typeof req.body.completed !== "boolean") {
            return res.status(400).json({ message: "Completed must be true or false" });
        }
        const todo = await findOwnedTodo(req, res);
        if (!todo) return;
        todo.completed = req.body.completed;
        await todo.save();
        res.json(todoDto(todo));
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.delete("/api/todos/:id", auth, async (req, res) => {
    try {
        const todo = await findOwnedTodo(req, res);
        if (!todo) return;
        await todo.deleteOne();
        res.json({ message: "Task deleted" });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
});

app.get(["/", "/index.html"], (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/styles.css", (req, res) => {
    res.sendFile(path.join(__dirname, "styles.css"));
});

app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
});

app.use("/To-Do-Img", express.static(path.join(__dirname, "To-Do-Img"), {
    index: false,
    dotfiles: "ignore"
}));

connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}).catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
});
