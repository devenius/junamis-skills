"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const ms = require("ms");

const port = Number(process.env.PORT || 8080);
const startedAt = Date.now();
const logFile = path.join(__dirname, "logs", "server.log");

function log(line) {
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`);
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
    console.log(`inventory-api listening on ${port}`);
  });

  const shutdown = (signal) => {
    log(`shutdown ${signal}`);
    server.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

module.exports = { createServer };
