const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const server = http.createServer((req, res) => {
  fs.readFile(path.join(__dirname, "index.html"), (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end("Dosya okunamadi");
      return;
    }

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server });
const rooms = {};

wss.on("connection", (ws) => {
  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === "join") {
        const room = data.room;

        if (!rooms[room]) rooms[room] = [];

        if (rooms[room].length >= 2) {
          ws.send(JSON.stringify({ type: "error", message: "Oda dolu" }));
          return;
        }

        ws.room = room;
        rooms[room].push(ws);

        ws.send(JSON.stringify({ type: "joined", room }));

        rooms[room].forEach((player) => {
          if (player !== ws && player.readyState === WebSocket.OPEN) {
            player.send(JSON.stringify({ type: "opponent" }));
          }
        });
      }

      if (data.type === "move" && ws.room) {
        rooms[ws.room].forEach((player) => {
          if (player !== ws && player.readyState === WebSocket.OPEN) {
            player.send(JSON.stringify({
              type: "move",
              x: data.x,
              y: data.y
            }));
          }
        });
      }
    } catch (e) {}
  });

  ws.on("close", () => {
    if (ws.room && rooms[ws.room]) {
      rooms[ws.room] = rooms[ws.room].filter(p => p !== ws);
      if (rooms[ws.room].length === 0) delete rooms[ws.room];
    }
  });
});

server.listen(process.env.PORT || 3000);
