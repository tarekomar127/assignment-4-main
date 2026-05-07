const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const router = express.Router();
const PORT = 3000;
const USERS_FILE = path.resolve("users.json");

app.use(express.json());

// ── helpers ──────────────────────────────────────────────
const readUsers = async () => JSON.parse(await fs.readFile(USERS_FILE, "utf-8"));
const saveUsers = async (data) => fs.writeFile(USERS_FILE, JSON.stringify(data), "utf-8");
const notFound = (res, msg = "Not found") => res.status(404).json({ message: msg });
const badReq  = (res, msg)              => res.status(400).json({ message: msg });

// ── routes ───────────────────────────────────────────────
router.get("/user", async (req, res) => {
  const { users } = await readUsers();
  res.json(users);
});

router.get("/user/getUserByName", async (req, res) => {
  const { name } = req.query;
  if (!name) return badReq(res, "name query is required");

  const { users } = await readUsers();
  const user = users.find((u) => u.name === name);
  return user ? res.json(user) : notFound(res, "User not found");
});

router.get("/user/filter", async (req, res) => {
  const { minAge } = req.query;
  if (!minAge) return badReq(res, "minAge query is required");

  const { users } = await readUsers();
  const result = users.filter((u) => u.age > Number(minAge));
  return result.length ? res.json(result) : notFound(res, "No users found");
});

router.get("/user/:id", async (req, res) => {
  const { users } = await readUsers();
  const user = users.find((u) => u.id == req.params.id);
  return user ? res.json(user) : notFound(res, "User not found");
});

router.post("/signUp", async (req, res) => {
  const data = await readUsers();
  const exists = data.users.some((u) => u.email === req.body.email);
  if (exists) return res.status(409).json({ message: "User already exists" });

  data.users.push({ id: data.users.length + 1, ...req.body });
  await saveUsers(data);
  res.status(201).json({ message: "User created" });
});

router.patch("/update/:id", async (req, res) => {
  const data = await readUsers();
  const index = data.users.findIndex((u) => u.id == req.params.id);
  if (index < 0) return notFound(res, "User not found");

  data.users[index] = { ...data.users[index], ...req.body };
  await saveUsers(data);
  res.json({ message: "User updated" });
});

router.delete("/delete{/:id}", async (req, res) => {
  const id = req.params.id || req.body.id;
  const data = await readUsers();
  const filtered = data.users.filter((u) => u.id != id);
  if (filtered.length === data.users.length) return notFound(res, "User not found");

  await saveUsers({ users: filtered });
  res.json({ message: "User deleted" });
});

// ── error handler ─────────────────────────────────────────
app.use(router);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
});
