const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Y = require("yjs");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get("/", (req, res) => res.sendFile(__dirname + "/index.html"));

const documents = new Map(); // room -> Yjs document
const languages = new Map();

io.on("connection", (socket) => {
  const room = socket.handshake.query.room;
  socket.join(room);
  socket.data.name = socket.handshake.query.name;
const sendUsers = async () => {
  const people = await io.in(room).fetchSockets();
  io.to(room).emit("users", people.map((p) => p.data.name));
};
sendUsers();
socket.on("disconnect", sendUsers);
socket.on("cursor", (pos) => {
  socket.to(room).emit("cursor", { id: socket.id, name: socket.data.name, pos });
});
socket.on("disconnect", () => io.to(room).emit("cursor-gone", socket.id));

  if (!documents.has(room)) documents.set(room, new Y.Doc());
  const doc = documents.get(room);

  socket.emit("yjs-update", Y.encodeStateAsUpdate(doc));
  socket.on("yjs-update", (update) => {
    Y.applyUpdate(doc, new Uint8Array(update));
    socket.to(room).emit("yjs-update", update);
  });

  socket.emit("language-change", languages.get(room) || "javascript");
  socket.on("language-change", (lang) => {
    languages.set(room, lang);
    socket.to(room).emit("language-change", lang);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Running on port " + PORT));