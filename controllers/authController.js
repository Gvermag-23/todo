const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const {
    parseUsername,
    parsePassword,
    parseLoginPassword,
} = require("../middleware/validate");

function makeToken(user) {
    return jwt.sign(
        {
            id: user._id.toString(),
            username: user.username,
            tv: typeof user.tokenVersion === "number" ? user.tokenVersion : 0,
        },
        env.jwtSecret,
        { expiresIn: "1d" }
    );
}

function cookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    };
}

function setTokenCookie(res, token) {
    res.cookie("token", token, cookieOptions());
}

function clearTokenCookie(res) {
    res.clearCookie("token", {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
    });
}

async function signup(req, res, next) {
    try {
        const usernameResult = parseUsername(req.body.username);
        if (usernameResult.error) {
            return res.status(400).json({ message: usernameResult.error });
        }
        const passwordResult = parsePassword(req.body.password);
        if (passwordResult.error) {
            return res.status(400).json({ message: passwordResult.error });
        }

        const existing = await User.findOne({ username: usernameResult.value });
        if (existing) {
            return res.status(409).json({ message: "Username already taken" });
        }

        const hashed = await bcrypt.hash(passwordResult.value, 10);
        const user = await User.create({
            username: usernameResult.value,
            password: hashed,
        });
        setTokenCookie(res, makeToken(user));
        return res.status(201).json({ username: user.username });
    } catch (err) {
        return next(err);
    }
}

async function login(req, res, next) {
    try {
        const usernameResult = parseUsername(req.body.username);
        const passwordResult = parseLoginPassword(req.body.password);
        if (usernameResult.error || passwordResult.error) {
            return res
                .status(400)
                .json({ message: "Invalid username or password" });
        }

        const user = await User.findOne({ username: usernameResult.value });
        if (!user) {
            return res
                .status(400)
                .json({ message: "Invalid username or password" });
        }

        const ok = await bcrypt.compare(passwordResult.value, user.password);
        if (!ok) {
            return res
                .status(400)
                .json({ message: "Invalid username or password" });
        }

        setTokenCookie(res, makeToken(user));
        return res.json({ username: user.username });
    } catch (err) {
        return next(err);
    }
}

async function logout(req, res, next) {
    try {
        await User.updateOne(
            { _id: req.user.id },
            { $inc: { tokenVersion: 1 } }
        );
        clearTokenCookie(res);
        return res.json({ message: "Logged out" });
    } catch (err) {
        return next(err);
    }
}

function me(req, res) {
    return res.json({ username: req.user.username });
}

module.exports = { signup, login, logout, me };
