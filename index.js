const express = require("express");
require("./db");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const Document = require("./models/Document");
const documentRoutes = require("./routes/documentRoutes");

const activeUsers = {};
const documentStore = {};

const app = express();
app.use(cors());
app.use("/api", documentRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("join-room", (docId) => {
    // Load document from MongoDB if available
    Document.findOneAndUpdate(
      { docId },
      { $setOnInsert: { content: "" } },
      { upsert: true, new: true }
    ).then((doc) => {
      socket.emit("receive-changes", doc.content);
    });

    socket.join(docId);
    console.log(`User ${socket.id} joined room: ${docId}`);

    // Track user
    if (!activeUsers[docId]) activeUsers[docId] = new Set();
    activeUsers[docId].add(socket.id);

    // Notify clients of updated count
    io.to(docId).emit("active-users", activeUsers[docId].size);

    // Send the saved document content to newly joined user
    if (documentStore[docId]) {
      socket.emit("receive-changes", documentStore[docId]);
    }

    // Save incoming changes
    socket.on("send-changes", ({ docId, data }) => {
      documentStore[docId] = data; // 🧠 Save in memory
      socket.to(docId).emit("receive-changes", data); // 🔁 Broadcast to others

      // save to MongoDB
      Document.findOneAndUpdate(
        { docId },
        { content: data },
        { upsert: true }
      ).exec();
    });

    // Leave logic
    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);
      activeUsers[docId]?.delete(socket.id);

      // Cleanup if no users left
      if (activeUsers[docId]) {
        activeUsers[docId].delete(socket.id);

        if (activeUsers[docId].size === 0) {
          delete activeUsers[docId];
        } else {
          io.to(docId).emit("active-users", activeUsers[docId].size);
        }
      }
    });
  });
});

server.listen(3001, () => {
  console.log("Server running on port 3001");
});
