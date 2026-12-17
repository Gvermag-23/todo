const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

async function auth(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ message: "Not authenticated" });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, env.jwtSecret);
    } catch (_err) {
        return res.status(401).json({ message: "Session expired" });
    }

    if (!decoded.id || typeof decoded.tv !== "number") {
        return res.status(401).json({ message: "Session expired" });
    }

    try {
        const user = await User.findById(decoded.id).select(
            "username tokenVersion"
        );
        const tokenVersion =
            user && typeof user.tokenVersion === "number"
                ? user.tokenVersion
                : 0;
        if (!user || tokenVersion !== decoded.tv) {
            return res.status(401).json({ message: "Session expired" });
        }
        req.user = { id: user._id.toString(), username: user.username };
        return next();
    } catch (err) {
        return next(err);
    }
}

module.exports = auth;
