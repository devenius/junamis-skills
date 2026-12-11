"use strict";

const http = require("node:http");
const ms = require("ms");

const port = Number(process.env.PORT || 8080);
const startedAt = Date.now();

function log(line) {
  console.log(`${new Date().toISOString()} ${line}`);
}

function createServer() {
  return http.createServer((req, res) => {
    log(`${req.method} ${req.url}`);

    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({ status: "ok", uptime: ms(Date.now() - startedAt) }),
      );
      return;
    }

    res.writeHead(200, { "content-type": "text/plain" });
    res.end(`inventory-api up ${ms(Date.now() - startedAt)}\n`);
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(port, "0.0.0.0", () => {
    log(`inventory-api listening on ${port}`);
  });

  const shutdown = (signal) => {
    log(`shutdown ${signal}`);
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

module.exports = { createServer };
