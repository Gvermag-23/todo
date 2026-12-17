function parseUsername(value) {
    const username = typeof value === "string" ? value.trim() : "";
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
        return {
            error: "Username must be 3-30 characters using letters, numbers, or underscore",
        };
    }
    return { value: username };
}

function parsePassword(value) {
    const password = typeof value === "string" ? value : "";
    if (password.length < 8 || password.length > 72) {
        return { error: "Password must be 8-72 characters" };
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        return { error: "Password must include a letter and a number" };
    }
    return { value: password };
}

function parseLoginPassword(value) {
    const password = typeof value === "string" ? value : "";
    if (!password) {
        return { error: "Password is required" };
    }
    return { value: password };
}

function parseTodoText(value) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) {
        return { error: "Task cannot be empty" };
    }
    if (text.length > 200) {
        return { error: "Task must be 200 characters or fewer" };
    }
    return { value: text };
}

module.exports = {
    parseUsername,
    parsePassword,
    parseLoginPassword,
    parseTodoText,
};
