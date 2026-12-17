const inputBox = document.getElementById("input-box");
const addButton = document.querySelector(".row button");
const listContainer = document.getElementById("list-container");
const statusMessage = document.getElementById("status-message");
const authBox = document.getElementById("auth-box");
const todoApp = document.getElementById("todo-app");
const authTitle = document.getElementById("auth-title");
const authMessage = document.getElementById("auth-message");
const authSubmit = document.getElementById("auth-submit");
const authToggleText = document.getElementById("auth-toggle-text");
const authToggleLink = document.getElementById("auth-toggle-link");
const userLabel = document.getElementById("user-label");

let isLoginMode = true;
let todos = [];

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    authTitle.textContent = isLoginMode ? "Login" : "Sign Up";
    authSubmit.textContent = isLoginMode ? "Login" : "Sign Up";
    authToggleText.textContent = isLoginMode
        ? "Don't have an account?"
        : "Already have an account?";
    authToggleLink.textContent = isLoginMode ? "Sign up" : "Login";
    authMessage.textContent = "";
}

function setStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", isError);
}

function isAuthError(err) {
    return err && err.message === "AUTH";
}

function showAuth(message = "") {
    authBox.style.display = "block";
    todoApp.style.display = "none";
    todos = [];
    listContainer.innerHTML = "";
    authMessage.textContent = message;
    setStatus("");
}

async function showTodo(username) {
    userLabel.textContent = username;
    authBox.style.display = "none";
    todoApp.style.display = "block";
    authMessage.textContent = "";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    setStatus("");
    await loadTasks();
}

async function apiFetch(url, options = {}) {
    const res = await fetch(url, options);
    if (res.status === 401) {
        showAuth("Session expired. Please log in again.");
        throw new Error("AUTH");
    }
    return res;
}

async function handleAuth() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    if (!username || !password) {
        authMessage.textContent = "Username and password are required.";
        return;
    }
    const endpoint = isLoginMode ? "/api/login" : "/api/signup";
    try {
        const res = await apiFetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok) {
            authMessage.textContent = data.message || "Something went wrong.";
            return;
        }
        await showTodo(data.username);
    } catch (err) {
        if (!isAuthError(err)) {
            authMessage.textContent = "Could not connect to server.";
        }
    }
}

async function handleLogout() {
    try {
        const res = await apiFetch("/api/logout", { method: "POST" });
        if (!res.ok) {
            const data = await res.json();
            setStatus(data.message || "Could not log out.", true);
            return;
        }
        showAuth();
    } catch (err) {
        if (!isAuthError(err)) {
            setStatus("Could not connect to server.", true);
        }
    }
}

async function checkSession() {
    try {
        const res = await fetch("/api/me");
        if (!res.ok) {
            showAuth();
            return;
        }
        const data = await res.json();
        await showTodo(data.username);
    } catch (_err) {
        showAuth();
    }
}

function renderTasks() {
    listContainer.innerHTML = "";
    if (todos.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-state";
        empty.textContent = "No tasks yet. Add one above.";
        listContainer.appendChild(empty);
        return;
    }
    todos.forEach((todo) => {
        const li = document.createElement("li");
        li.dataset.id = todo.id;
        li.className = todo.completed ? "checked" : "";
        li.textContent = todo.text;
        const span = document.createElement("span");
        span.textContent = "\u00d7";
        li.appendChild(span);
        listContainer.appendChild(li);
    });
}

async function loadTasks() {
    try {
        const res = await apiFetch("/api/todos");
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setStatus(data.message || "Could not load tasks.", true);
            return;
        }
        todos = await res.json();
        renderTasks();
        setStatus("");
    } catch (err) {
        if (!isAuthError(err)) {
            setStatus("Could not load tasks.", true);
        }
    }
}

async function addTask() {
    const text = inputBox.value.trim();
    if (!text) {
        setStatus("Write something first.", true);
        return;
    }
    if (text.length > 200) {
        setStatus("Task must be 200 characters or fewer.", true);
        return;
    }
    addButton.disabled = true;
    try {
        const res = await apiFetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
        });
        const data = await res.json();
        if (!res.ok) {
            setStatus(data.message || "Could not add task.", true);
            return;
        }
        todos.push(data);
        inputBox.value = "";
        renderTasks();
        setStatus("");
    } catch (err) {
        if (!isAuthError(err)) {
            setStatus("Could not connect to server.", true);
        }
    } finally {
        addButton.disabled = false;
    }
}

async function toggleTask(id) {
    const task = todos.find((todo) => todo.id === id);
    if (!task) return;
    try {
        const res = await apiFetch("/api/todos/" + id, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ completed: !task.completed }),
        });
        const data = await res.json();
        if (!res.ok) {
            setStatus(data.message || "Could not update task.", true);
            return;
        }
        todos = todos.map((todo) => (todo.id === id ? data : todo));
        renderTasks();
        setStatus("");
    } catch (err) {
        if (!isAuthError(err)) {
            setStatus("Could not connect to server.", true);
        }
    }
}

async function deleteTask(id) {
    try {
        const res = await apiFetch("/api/todos/" + id, { method: "DELETE" });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setStatus(data.message || "Could not delete task.", true);
            return;
        }
        todos = todos.filter((todo) => todo.id !== id);
        renderTasks();
        setStatus("");
    } catch (err) {
        if (!isAuthError(err)) {
            setStatus("Could not connect to server.", true);
        }
    }
}

listContainer.addEventListener("click", (e) => {
    const li = e.target.closest("li");
    if (!li || !li.dataset.id) return;
    if (e.target.tagName === "SPAN") {
        deleteTask(li.dataset.id);
        return;
    }
    toggleTask(li.dataset.id);
});

inputBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        addTask();
    }
});

window.toggleAuthMode = toggleAuthMode;
window.handleAuth = handleAuth;
window.handleLogout = handleLogout;
window.addTask = addTask;

checkSession();
