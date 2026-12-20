const WebSocket = require("ws");
const http = require("http");

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("FuckSoccer Online Server");
});

const wss = new WebSocket.Server({ server });

const rooms = {};

function code() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

wss.on("connection", ws => {
  ws.on("message", message => {
    let data;
    try {
      data = JSON.parse(message);
    } catch {
      return;
    }

    if (data.type === "join") {
      const room = data.room || code();
      if (!rooms[room]) rooms[room] = [];

      if (rooms[room].length >= 2) {
        ws.send(JSON.stringify({ type: "error", message: "Oda dolu" }));
        return;
      }

      rooms[room].push(ws);
      ws.room = room;
      ws.send(JSON.stringify({ type: "joined", room }));

      rooms[room].forEach(player => {
        if (player !== ws && player.readyState === WebSocket.OPEN) {
          player.send(JSON.stringify({ type: "opponent" }));
        }
      });
    }

    if (data.type === "move" && ws.room) {
      rooms[ws.room]?.forEach(player => {
        if (player !== ws && player.readyState === WebSocket.OPEN) {
          player.send(JSON.stringify({ type: "move", x: data.x, y: data.y }));
        }
      });
    }
  });

  ws.on("close", () => {
    if (ws.room) {
      rooms[ws.room] = (rooms[ws.room] || []).filter(p => p !== ws);
      if (!rooms[ws.room].length) delete rooms[ws.room];
    }
  });
});

server.listen(process.env.PORT || 3000);
