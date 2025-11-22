require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors({
  origin: "http://localhost:5250",
  credentials: true
}));
app.use(express.json({ limit: "10mb" })); // para imagenes base64

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("Mongo error", err));


const userSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  passwordHash: String
});

const drawingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: String,
  imageData: String, 
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);
const Drawing = mongoose.model("Drawing", drawingSchema);

function auth(req, res, next) {
  const header = req.headers["authorization"];
  if (!header) return res.status(401).json({ message: "Missing token" });

  const [type, token] = header.split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Invalid token format" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already used" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash });

    res.status(201).json({ message: "User created" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { sub: user._id.toString(), email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({ token, email: user.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


app.get("/api/drawings", auth, async (req, res) => {
  try {
    const drawings = await Drawing.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(drawings);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/drawings/:id", auth, async (req, res) => {
  try {
    const drawing = await Drawing.findOne({ _id: req.params.id, userId: req.userId });
    if (!drawing) return res.status(404).json({ message: "Not found" });
    res.json(drawing);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/drawings", auth, async (req, res) => {
  try {
    const { title, imageData } = req.body;
    if (!imageData) return res.status(400).json({ message: "imageData required" });

    const drawing = await Drawing.create({
      userId: req.userId,
      title: title || "Untitled",
      imageData
    });

    res.status(201).json(drawing);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/drawings/:id", auth, async (req, res) => {
  try {
    const { title, imageData } = req.body;
    const drawing = await Drawing.findOne({ _id: req.params.id, userId: req.userId });
    if (!drawing) return res.status(404).json({ message: "Not found" });

    if (title) drawing.title = title;
    if (imageData) drawing.imageData = imageData;
    drawing.updatedAt = new Date();
    await drawing.save();

    res.json(drawing);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log("API listening on port " + port);
});
