const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function publicUser(user) {
  return {
    username: user.username,
    age: user.age,
    gender: user.gender,
    country: user.country,
    role: user.role,
    bio: user.bio,
    relationship: user.relationship,
    mood: user.mood,
    createdAt: user.createdAt
  };
}

router.post("/register", async (req, res) => {
  try {
    const { username, password, age, gender, country } = req.body;
    const cleanUsername = String(username || "").trim();
    const cleanPassword = String(password || "");

    if (!cleanUsername || !cleanPassword || age === undefined) {
      return res.status(400).json({ message: "Please complete all required fields." });
    }

    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 20) {
      return res.status(400).json({ message: "Age must be between 13 and 20." });
    }

    if (cleanPassword.length < 6) {
      return res.status(400).json({ message: "Password must have at least 6 characters." });
    }

    const exists = await User.findOne({ usernameLower: cleanUsername.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: "That username is already taken." });
    }

    const ownerUsername = String(process.env.OWNER_USERNAME || "ahya").toLowerCase();
    const role = cleanUsername.toLowerCase() === ownerUsername ? "OWNER" : "USER";
    const passwordHash = await bcrypt.hash(cleanPassword, 12);

    const user = await User.create({
      username: cleanUsername,
      usernameLower: cleanUsername.toLowerCase(),
      password: passwordHash,
      age: numericAge,
      gender: String(gender || "Other"),
      country: String(country || "Not set"),
      role
    });

    res.status(201).json({
      message: role === "OWNER" ? "Owner account created." : "Account created successfully.",
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Could not create the account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const usernameLower = String(req.body.username || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const user = await User.findOne({ usernameLower });
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    if (user.banned) {
      return res.status(403).json({ message: "This account is banned." });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    const ownerUsername = String(process.env.OWNER_USERNAME || "ahya").toLowerCase();
    if (user.usernameLower === ownerUsername && user.role !== "OWNER") {
      user.role = "OWNER";
      await user.save();
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful.",
      token,
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Could not log in." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.auth.userId).select("-password");
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json(publicUser(user));
});

router.get("/profile/:username", requireAuth, async (req, res) => {
  const user = await User.findOne({
    usernameLower: String(req.params.username || "").toLowerCase()
  }).select("-password");

  if (!user) return res.status(404).json({ message: "User not found." });
  res.json(publicUser(user));
});

module.exports = router;
