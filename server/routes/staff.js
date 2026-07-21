const express = require("express");
const User = require("../models/User");
const { requireOwner } = require("../middleware/auth");

const router = express.Router();

const assignableRoles = [
  "CO_OWNER",
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "SUPER_VIP",
  "VIP",
  "USER"
];

router.post("/role", requireOwner, async (req, res) => {
  try {
    const usernameLower = String(req.body.username || "").trim().toLowerCase();
    const role = String(req.body.role || "").toUpperCase();

    if (!assignableRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role." });
    }

    const user = await User.findOne({ usernameLower });
    if (!user) return res.status(404).json({ message: "User not found." });

    if (user.role === "OWNER") {
      return res.status(400).json({ message: "The Owner role cannot be changed." });
    }

    user.role = role;
    await user.save();

    const io = req.app.get("io");
    io?.emit("role updated", {
      username: user.username,
      role
    });

    res.json({ message: `${user.username} is now ${role}.` });
  } catch (error) {
    console.error("Role error:", error);
    res.status(500).json({ message: "Could not update the role." });
  }
});

module.exports = router;
