require("dotenv").config();
const http = require("http");
const app = require("./app");
const pool = require("./config/db");
const { Server } = require("socket.io");
const reminderService = require("./services/reminderService");
const { ensureTagTables } = require("./models/tagModel");

const PORT = Number(process.env.PORT || process.env.APP_PORT || 5000);
const HOST = process.env.HOST || "0.0.0.0";

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173")
      .split(",")
      .map((origin) => origin.trim()),
    credentials: true
  }
});

// Store connected users for notifications
const connectedUsers = new Map();

// WebSocket event handlers
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // User joins their notification room
  socket.on("join_notifications", (userId) => {
    socket.join(`user_${userId}`);
    connectedUsers.set(userId, socket.id);
    console.log(`User ${userId} joined notifications room`);
  });

  // User leaves
  socket.on("disconnect", () => {
    // Find and remove the user from connectedUsers
    for (let [userId, socketId] of connectedUsers.entries()) {
      if (socketId === socket.id) {
        connectedUsers.delete(userId);
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
  });
});

// Make io accessible to routes
app.locals.io = io;
app.locals.connectedUsers = connectedUsers;

async function startServer() {
  try {
    // Validate database connectivity once on boot.
    await pool.query("SELECT 1");
    await ensureTagTables();
    await reminderService.ensureReminderTable();

    // Start the reminder service
    reminderService.start();

    server.listen(PORT, HOST, () => {
      const displayHost = HOST === "0.0.0.0" ? "localhost" : HOST;
      console.log(`Backend running on http://${displayHost}:${PORT}`);
      console.log(`WebSocket server initialized`);
      console.log(`Email reminder service started`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
