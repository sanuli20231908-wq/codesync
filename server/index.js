const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const rooms = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join_room", ({ roomId, username }) => {
    if (!roomId || !username) return;

    socket.join(roomId);

    if (!rooms[roomId]) {
      rooms[roomId] = {
        code: "// Start coding here...",
        language: "javascript",
        users: [],
      };
    }

    const existingUser = rooms[roomId].users.find(
      (user) => user.socketId === socket.id
    );

    if (!existingUser) {
      rooms[roomId].users.push({
        socketId: socket.id,
        username,
      });
    }

    socket.emit("load_code", {
      code: rooms[roomId].code,
      language: rooms[roomId].language,
      users: rooms[roomId].users,
    });

    io.to(roomId).emit("users_update", rooms[roomId].users);

    console.log(`${username} joined room ${roomId}`);
    console.log("Users in room:", rooms[roomId].users);
  });

  socket.on("code_change", ({ roomId, code }) => {
    if (!rooms[roomId]) return;

    rooms[roomId].code = code;
    socket.to(roomId).emit("receive_code", code);
  });

  socket.on("language_change", ({ roomId, language }) => {
    if (!rooms[roomId]) return;

    rooms[roomId].language = language;
    io.to(roomId).emit("receive_language", language);
  });

  socket.on("disconnecting", () => {
    const joinedRooms = [...socket.rooms].filter((room) => room !== socket.id);

    joinedRooms.forEach((roomId) => {
      if (!rooms[roomId]) return;

      rooms[roomId].users = rooms[roomId].users.filter(
        (user) => user.socketId !== socket.id
      );

      io.to(roomId).emit("users_update", rooms[roomId].users);

      if (rooms[roomId].users.length === 0) {
        delete rooms[roomId];
      }
    });

    console.log("User disconnected:", socket.id);
  });
});

app.get("/", (req, res) => {
  res.send("CodeSync backend running");
});

server.listen(5050, () => {
  console.log("Server running on port 5050");
});