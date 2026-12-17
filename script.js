const inputBox = document.getElementById("input-box");
const listContainer = document.getElementById("list-container");
const authBox = document.getElementById("auth-box");
const todoApp = document.getElementById("todo-app");
const authTitle = document.getElementById("auth-title");
const authMessage = document.getElementById("auth-message");
const authSubmit = document.getElementById("auth-submit");
const authToggleText = document.getElementById("auth-toggle-text");
const authToggleLink = document.getElementById("auth-toggle-link");
const userLabel = document.getElementById("user-label");

let isLoginMode = true;
let currentUser = null;
let todos = [];

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    authTitle.textContent = isLoginMode ? "Login" : "Sign Up";
    authSubmit.textContent = isLoginMode ? "Login" : "Sign Up";
    authToggleText.textContent = isLoginMode ? "Don't have an account?" : "Already have an account?";
    authToggleLink.textContent = isLoginMode ? "Sign up" : "Login";
    authMessage.textContent = "";
}

function showAuth() {
    authBox.style.display = "block";
    todoApp.style.display = "none";
    currentUser = null;
    todos = [];
    listContainer.innerHTML = "";
}

async function showTodo(username) {
    currentUser = username;
    userLabel.textContent = username;
    authBox.style.display = "none";
    todoApp.style.display = "block";
    authMessage.textContent = "";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    await loadTasks();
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
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok) {
            authMessage.textContent = data.message || "Something went wrong.";
            return;
        }
        await showTodo(data.username);
    } catch (err) {
        authMessage.textContent = "Could not connect to server.";
    }
}

async function handleLogout() {
    try {
        await fetch("/api/logout", { method: "POST" });
    } catch (err) {
        authMessage.textContent = "Could not connect to server.";
    }
    showAuth();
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
    } catch (err) {
        showAuth();
    }
}

function renderTasks() {
    listContainer.innerHTML = "";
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
        const res = await fetch("/api/todos");
        if (!res.ok) {
            todos = [];
            renderTasks();
            return;
        }
        todos = await res.json();
        renderTasks();
    } catch (err) {
        todos = [];
        renderTasks();
    }
}

async function addTask() {
    const text = inputBox.value.trim();
    if (!text) {
        alert("You must write something!");
        return;
    }
    if (text.length > 200) {
        alert("Task must be 200 characters or fewer.");
        return;
    }
    try {
        const res = await fetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.message || "Could not add task.");
            return;
        }
        todos.push(data);
        inputBox.value = "";
        renderTasks();
    } catch (err) {
        alert("Could not connect to server.");
    }
}

async function toggleTask(id) {
    const task = todos.find((todo) => todo.id === id);
    if (!task) return;
    try {
        const res = await fetch("/api/todos/" + id, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ completed: !task.completed })
        });
        const data = await res.json();
        if (!res.ok) {
            alert(data.message || "Could not update task.");
            return;
        }
        todos = todos.map((todo) => todo.id === id ? data : todo);
        renderTasks();
    } catch (err) {
        alert("Could not connect to server.");
    }
}

async function deleteTask(id) {
    try {
        const res = await fetch("/api/todos/" + id, { method: "DELETE" });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            alert(data.message || "Could not delete task.");
            return;
        }
        todos = todos.filter((todo) => todo.id !== id);
        renderTasks();
    } catch (err) {
        alert("Could not connect to server.");
    }
}

listContainer.addEventListener("click", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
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

checkSession();
