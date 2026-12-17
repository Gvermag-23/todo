function notFound(_req, res) {
    res.status(404).json({ message: "Not found" });
}

function errorHandler(err, _req, res, _next) {
    if (res.headersSent) {
        return;
    }
    if (err && err.code === 11000) {
        return res.status(409).json({ message: "Username already taken" });
    }
    if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Invalid JSON" });
    }
    const status = err.status || 500;
    const message = status >= 500 ? "Server error" : err.message;
    if (status >= 500) {
        console.error(err);
    }
    return res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
