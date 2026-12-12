"use strict";

const http = require("node:http");
const fs = require("node:fs");
const ms = require("ms");

const port = Number(process.env.PORT || 8080);
const startedAt = Date.now();
const logFile = process.env.LOG_FILE || "/tmp/inventory-api.log";

function log(line) {
  const entry = `${new Date().toISOString()} ${line}\n`;
  try {
    fs.appendFileSync(logFile, entry);
  } catch {
    process.stdout.write(entry);
  }
}

function createServer() {
  return http.createServer((req, res) => {
    log(`${req.method} ${req.url}`);

    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "ok", uptime: ms(Date.now() - startedAt) }));
      return;
    }

    res.writeHead(200, { "content-type": "text/plain" });
    res.end(`inventory-api up ${ms(Date.now() - startedAt)}\n`);
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(port, "0.0.0.0", () => log(`inventory-api listening on ${port}`));
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

module.exports = { createServer };
