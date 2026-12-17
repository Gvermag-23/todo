const mongoose = require("mongoose");
const Todo = require("../models/Todo");
const { parseTodoText } = require("../middleware/validate");

function todoDto(todo) {
    return {
        id: todo._id.toString(),
        text: todo.text,
        completed: todo.completed,
        createdAt: todo.createdAt,
    };
}

async function getOwnedTodo(req) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return { error: { status: 400, message: "Invalid task id" } };
    }
    const todo = await Todo.findOne({
        _id: req.params.id,
        userId: req.user.id,
    });
    if (!todo) {
        return { error: { status: 404, message: "Task not found" } };
    }
    return { todo };
}

async function list(req, res, next) {
    try {
        const todos = await Todo.find({ userId: req.user.id }).sort({
            createdAt: 1,
        });
        return res.json(todos.map(todoDto));
    } catch (err) {
        return next(err);
    }
}

async function create(req, res, next) {
    try {
        const textResult = parseTodoText(req.body.text);
        if (textResult.error) {
            return res.status(400).json({ message: textResult.error });
        }
        const todo = await Todo.create({
            userId: req.user.id,
            text: textResult.value,
        });
        return res.status(201).json(todoDto(todo));
    } catch (err) {
        return next(err);
    }
}

async function update(req, res, next) {
    try {
        if (typeof req.body.completed !== "boolean") {
            return res
                .status(400)
                .json({ message: "Completed must be true or false" });
        }
        const result = await getOwnedTodo(req);
        if (result.error) {
            return res
                .status(result.error.status)
                .json({ message: result.error.message });
        }
        result.todo.completed = req.body.completed;
        await result.todo.save();
        return res.json(todoDto(result.todo));
    } catch (err) {
        return next(err);
    }
}

async function remove(req, res, next) {
    try {
        const result = await getOwnedTodo(req);
        if (result.error) {
            return res
                .status(result.error.status)
                .json({ message: result.error.message });
        }
        await result.todo.deleteOne();
        return res.json({ message: "Task deleted" });
    } catch (err) {
        return next(err);
    }
}

module.exports = { list, create, update, remove };
