require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Y = require("yjs");
const { MongoClient } = require("mongodb");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get("/", (req, res) => res.sendFile(__dirname + "/index.html"));

const languages = new Map();
const docs = new Map();
const timers = new Map();
let rooms = null;

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    console.log("No MONGODB_URI found. Running without a database.");
    return;
  }
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  rooms = client.db("codetogether").collection("rooms");
  console.log("Connected to MongoDB");
}

function saveSoon(room, doc) {
  if (!rooms) return;
  clearTimeout(timers.get(room));
  timers.set(room, setTimeout(() => {
    rooms.updateOne(
      { _id: room },
      {
        $set: {
          data: Buffer.from(Y.encodeStateAsUpdate(doc)),
          language: languages.get(room) || "javascript",
        },
      },
      { upsert: true }
    ).catch((err) => console.log("Save failed:", err.message));
  }, 2000));
}

function getDoc(room) {
  if (!docs.has(room)) {
    docs.set(room, (async () => {
      const doc = new Y.Doc();
      try {
        if (rooms) {
          const saved = await rooms.findOne({ _id: room });
          if (saved) {
            const bytes = saved.data.buffer.slice(0, saved.data.position);
            Y.applyUpdate(doc, new Uint8Array(bytes));
            languages.set(room, saved.language);
          }
        }
      } catch (err) {
        console.log("Load failed:", err.message);
      }
      doc.on("update", () => saveSoon(room, doc));
      return doc;
    })());
  }
  return docs.get(room);
}

io.on("connection", async (socket) => {
  const room = socket.handshake.query.room;
  socket.join(room);
  socket.data.name = socket.handshake.query.name;

  const sendUsers = async () => {
    const people = await io.in(room).fetchSockets();
    io.to(room).emit("users", people.map((p) => p.data.name));
  };
  sendUsers();

  socket.on("cursor", (pos) => {
    socket.to(room).emit("cursor", { id: socket.id, name: socket.data.name, pos });
  });

  socket.on("disconnect", () => {
    sendUsers();
    io.to(room).emit("cursor-gone", socket.id);
  });

  const doc = await getDoc(room);

  socket.emit("yjs-update", Y.encodeStateAsUpdate(doc));
  socket.on("yjs-update", (update) => {
    Y.applyUpdate(doc, new Uint8Array(update));
    socket.to(room).emit("yjs-update", update);
  });

  socket.emit("language-change", languages.get(room) || "javascript");
  socket.on("language-change", (lang) => {
    languages.set(room, lang);
    saveSoon(room, doc);
    socket.to(room).emit("language-change", lang);
  });
});

const PORT = process.env.PORT || 3000;
connectDB()
  .catch((err) => console.log("Database error:", err.message))
  .finally(() => {
    server.listen(PORT, () => console.log("Running on port " + PORT));
  });