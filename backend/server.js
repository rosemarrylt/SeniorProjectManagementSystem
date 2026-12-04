require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });

const authRoutes = require("./routes/authRoutes");
const adminUserRoutes = require("./routes/adminUserRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const degreeProgramRoutes = require("./routes/degreeProgramRoutes");
const academicTermRoutes = require("./routes/academicTermRoutes");
const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const connectDB = require("./config/db");

const projectRoutes = require("./routes/projectRoutes");
const studentRoutes = require("./routes/studentRoutes");
const invitationRoutes = require("./routes/invitationRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const guidelineRoutes = require("./routes/guidelineRoutes");
const archiveRoutes = require("./routes/archiveRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();
const httpServer = http.createServer(app);

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (Postman, server-to-server) and configured frontends.
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
// Uploaded files require authentication and project membership (see routes/uploadRoutes.js).
app.use("/uploads", uploadRoutes);

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "Senior Project API is running!" });
});

app.use("/api/projects", projectRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/guidelines", guidelineRoutes);
app.use("/api/archive", archiveRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/departments", departmentRoutes);
app.use("/api/academic-programs", degreeProgramRoutes);
app.use("/api/admin/academic-terms", academicTermRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API route not found." });
});

app.use((err, req, res, next) => {
  console.error("Server error:", err);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ success: false, message: "File size must not exceed 10 MB." });
  }
  if (err.code === "LIMIT_FILE_COUNT") {
    return res.status(400).json({ success: false, message: "Only one file can be uploaded at a time." });
  }
  if (err.message === "Only PDF files are allowed." || err.message === "Invalid PDF file.") {
    return res.status(400).json({ success: false, message: err.message });
  }
  return res.status(500).json({ success: false, message: "Internal server error." });
});

// Socket.IO authentication: use the same JWT_SECRET and userId claim as authMiddleware.
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.userId) return next(new Error("Invalid token"));

    const user = await User.findById(decoded.userId).select("_id isActive");
    if (!user || !user.isActive) return next(new Error("User is inactive or not found"));

    socket.data.userId = String(user._id);
    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  const room = `user:${socket.data.userId}`;
  socket.join(room);
  console.log(`Socket connected: ${room}`);
  socket.on("disconnect", (reason) => {
    console.log(`Socket disconnected: ${room} (${reason})`);
  });
});

// Used by createNotifications.js after MongoDB insert succeeds.
app.set("io", io);
global.__notificationIO = io;

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    httpServer.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("Senior Project API + Socket.IO");
      console.log(`Server running on port ${PORT}`);
      console.log("MongoDB connected");
      console.log("Socket.IO ready");
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();

module.exports = { app, httpServer, io };
