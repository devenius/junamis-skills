#!/usr/bin/env node
import { run } from "../dist/comm/cli.js";

run(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(`error: unexpected: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
