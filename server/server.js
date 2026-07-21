require("dotenv").config();

const path = require("path");
const http = require("http");
const express = require("express");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const User = require("./models/User");
const authRoutes = require("./routes/auth");
const staffRoutes = require("./routes/staff");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set("io", io);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));

app.use("/api/auth", authRoutes);
app.use("/api/staff", staffRoutes);

const connected = new Map();

function onlineList() {
  return [...connected.values()].map(({ socketId, userId, ...safe }) => safe);
}

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    socket.auth = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error("AUTH_REQUIRED"));
  }
});

io.on("connection", async (socket) => {
  const user = await User.findById(socket.auth.userId).select("-password");

  if (!user || user.banned) {
    return socket.disconnect(true);
  }

  socket.userId = user._id.toString();
  socket.username = user.username;
  socket.currentRoom = "General";
  socket.join("General");

  connected.set(user.usernameLower, {
    socketId: socket.id,
    userId: user._id.toString(),
    username: user.username,
    role: user.role,
    age: user.age,
    gender: user.gender,
    country: user.country,
    bio: user.bio,
    relationship: user.relationship,
    mood: user.mood
  });

  io.emit("online users", onlineList());

  socket.on("join room", (roomName) => {
    const room = String(roomName || "General").slice(0, 40);
    socket.leave(socket.currentRoom);
    socket.join(room);
    socket.currentRoom = room;
  });

  socket.on("chat message", async (payload) => {
    const freshUser = await User.findById(socket.userId);
    if (!freshUser || freshUser.banned || freshUser.muted) return;

    const message = String(payload?.message || "").trim().slice(0, 500);
    if (!message) return;

    io.to(socket.currentRoom).emit("chat message", {
      username: freshUser.username,
      role: freshUser.role,
      message,
      room: socket.currentRoom,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      })
    });
  });

  socket.on("typing", () => {
    socket.to(socket.currentRoom).emit("typing", socket.username);
  });

  socket.on("stop typing", () => {
    socket.to(socket.currentRoom).emit("stop typing", socket.username);
  });

  socket.on("private message", (payload) => {
    const target = connected.get(String(payload?.to || "").trim().toLowerCase());
    const message = String(payload?.message || "").trim().slice(0, 500);

    if (!target || !message || target.userId === socket.userId) return;

    const data = {
      from: socket.username,
      to: target.username,
      message,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      })
    };

    io.to(target.socketId).emit("private message", data);
    socket.emit("private message sent", data);
  });

  socket.on("announcement", async (text) => {
    const freshUser = await User.findById(socket.userId);
    if (!freshUser || freshUser.role !== "OWNER") return;

    const message = String(text || "").trim().slice(0, 250);
    if (message) io.emit("announcement", { message });
  });

  socket.on("disconnect", () => {
    const current = connected.get(user.usernameLower);

    // A page refresh briefly creates a new socket before the old one closes.
    // Only remove the user when the disconnect belongs to the active socket.
    if (current?.socketId === socket.id) {
      connected.delete(user.usernameLower);
      io.emit("online users", onlineList());
    }
  });
});

const PORT = Number(process.env.PORT) || 3000;

connectDB()
  .then(() => {
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`🌊 TeenVerse running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  });
