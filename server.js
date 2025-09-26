const fs = require("fs");
const http = require("http");
const path = require("path");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
const LOG_FILE = "logs.txt";


let logBuffer = [];

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

function addToBuffer(line) {
  if (logBuffer.length >= 10) logBuffer.shift();
  logBuffer.push(line);
}

io.on("connection", (socket) => {
  console.log("connected ");

  socket.emit("init", logBuffer);

  socket.on("disconnect", () => {
    console.log("disconnected ");
  });
});

let lastSize = 0;
setInterval(() => {
  fs.stat(LOG_FILE, (err, stats) => {
    if (err) return;
    if (stats.size < lastSize) lastSize = 0;

    if (stats.size > lastSize) {
      const stream = fs.createReadStream(LOG_FILE, {
        start: lastSize,
        end: stats.size,
      });
      let remainder = "";
      stream.on("data", (chunk) => {
        const lines = (remainder + chunk.toString()).split("\n");
        remainder = lines.pop();
        lines.forEach((line) => {
          if (line.trim() !== "") {
            addToBuffer(line);
            io.emit("log", line); 
            console.log("Broadcast:", line);
          }
        });
      });
      stream.on("end", () => {
        lastSize = stats.size;
      });
    }
  });
}, 1000);

server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});