"use strict";

const http = require("node:http");
const ms = require("ms");

const port = Number(process.env.PORT || 8080);
const booted = Date.now();

function writeLine(line) {
  process.stdout.write(`${new Date().toISOString()} ${line}\n`);
}

function route(req) {
  if (req.url === "/health") {
    return {
      status: 503,
      type: "application/json",
      body: JSON.stringify({ status: "degraded", uptime: ms(Date.now() - booted) }),
    };
  }
  return {
    status: 200,
    type: "text/plain",
    body: `inventory-api up ${ms(Date.now() - booted)}\n`,
  };
}

function createServer() {
  return http.createServer((req, res) => {
    writeLine(`${req.method} ${req.url}`);
    const answer = route(req);
    res.writeHead(answer.status, { "content-type": answer.type });
    res.end(answer.body);
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(port, "0.0.0.0", () => {
    writeLine(`inventory-api listening on ${port}`);
  });
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => server.close(() => process.exit(0)));
  }
}

module.exports = { createServer };
