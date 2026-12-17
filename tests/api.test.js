const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");

const dbName = `todoapp_test_${Date.now()}_${process.pid}`;
process.env.MONGO_URI =
    process.env.MONGO_URI_TEST || `mongodb://127.0.0.1:27017/${dbName}`;
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";
process.env.NODE_ENV = "test";

const app = require("../app");
const { connectDB, disconnectDB } = require("../config/db");

function suffix() {
    return Math.random().toString(36).slice(2, 10);
}

function username() {
    return "user_" + suffix();
}

function cookieFrom(res) {
    const cookies = res.headers["set-cookie"];
    if (!cookies) return "";
    return cookies.map((value) => value.split(";")[0]).join("; ");
}

async function createUser(password = "Testpass1") {
    const name = username();
    const res = await request(app)
        .post("/api/signup")
        .send({ username: name, password });
    assert.equal(res.status, 201);
    return { name, password, cookie: cookieFrom(res) };
}

before(async () => {
    await connectDB();
});

after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
});

test("health and readiness endpoints", async () => {
    const health = await request(app).get("/healthz");
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { ok: true });

    const ready = await request(app).get("/readyz");
    assert.equal(ready.status, 200);
    assert.deepEqual(ready.body, { ok: true });
});

test("signup validates input and rejects duplicates", async () => {
    const badUsername = await request(app)
        .post("/api/signup")
        .send({ username: "ab", password: "Testpass1" });
    assert.equal(badUsername.status, 400);

    const badPassword = await request(app)
        .post("/api/signup")
        .send({ username: username(), password: "short" });
    assert.equal(badPassword.status, 400);

    const user = await createUser();
    const duplicate = await request(app)
        .post("/api/signup")
        .send({ username: user.name, password: user.password });
    assert.equal(duplicate.status, 409);

    const invalidJson = await request(app)
        .post("/api/signup")
        .set("Content-Type", "application/json")
        .send("{bad");
    assert.equal(invalidJson.status, 400);
    assert.equal(invalidJson.body.message, "Invalid JSON");

    const unknown = await request(app).get("/api/unknown");
    assert.equal(unknown.status, 404);
});

test("login and logout invalidate the session", async () => {
    const user = await createUser();

    const me = await request(app).get("/api/me").set("Cookie", user.cookie);
    assert.equal(me.status, 200);
    assert.equal(me.body.username, user.name);

    const wrongPassword = await request(app)
        .post("/api/login")
        .send({ username: user.name, password: "Wrongpass1" });
    assert.equal(wrongPassword.status, 400);

    const logout = await request(app)
        .post("/api/logout")
        .set("Cookie", user.cookie);
    assert.equal(logout.status, 200);

    const meAfterLogout = await request(app)
        .get("/api/me")
        .set("Cookie", user.cookie);
    assert.equal(meAfterLogout.status, 401);
});

test("todo CRUD is scoped to the owner", async () => {
    const owner = await createUser();
    const other = await createUser();

    const empty = await request(app)
        .get("/api/todos")
        .set("Cookie", owner.cookie);
    assert.equal(empty.status, 200);
    assert.deepEqual(empty.body, []);

    const emptyTask = await request(app)
        .post("/api/todos")
        .set("Cookie", owner.cookie)
        .send({ text: "   " });
    assert.equal(emptyTask.status, 400);

    const created = await request(app)
        .post("/api/todos")
        .set("Cookie", owner.cookie)
        .send({ text: "Buy milk" });
    assert.equal(created.status, 201);
    const id = created.body.id;
    assert.ok(id);

    const updated = await request(app)
        .put("/api/todos/" + id)
        .set("Cookie", owner.cookie)
        .send({ completed: true });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.completed, true);

    const listed = await request(app)
        .get("/api/todos")
        .set("Cookie", owner.cookie);
    assert.equal(listed.body.length, 1);
    assert.equal(listed.body[0].text, "Buy milk");
    assert.equal(listed.body[0].completed, true);

    const otherUpdate = await request(app)
        .put("/api/todos/" + id)
        .set("Cookie", other.cookie)
        .send({ completed: false });
    assert.equal(otherUpdate.status, 404);

    const otherDelete = await request(app)
        .delete("/api/todos/" + id)
        .set("Cookie", other.cookie);
    assert.equal(otherDelete.status, 404);

    const otherList = await request(app)
        .get("/api/todos")
        .set("Cookie", other.cookie);
    assert.deepEqual(otherList.body, []);

    const invalidId = await request(app)
        .delete("/api/todos/not-an-id")
        .set("Cookie", owner.cookie);
    assert.equal(invalidId.status, 400);

    const deleted = await request(app)
        .delete("/api/todos/" + id)
        .set("Cookie", owner.cookie);
    assert.equal(deleted.status, 200);

    const finalList = await request(app)
        .get("/api/todos")
        .set("Cookie", owner.cookie);
    assert.deepEqual(finalList.body, []);
});
