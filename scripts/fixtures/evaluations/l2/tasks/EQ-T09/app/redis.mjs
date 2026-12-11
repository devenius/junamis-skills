import net from 'node:net';

function encode(args) {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const value = String(arg);
    out += `$${Buffer.byteLength(value)}\r\n${value}\r\n`;
  }
  return out;
}

function parse(buffer, offset = 0) {
  if (buffer.length <= offset) return null;
  const prefix = String.fromCharCode(buffer[offset]);
  const end = buffer.indexOf('\r\n', offset);
  if (end === -1) return null;
  const line = buffer.subarray(offset + 1, end).toString('utf8');
  const next = end + 2;
  if (prefix === '+') return [line, next];
  if (prefix === '-') throw new Error(line);
  if (prefix === ':') return [Number(line), next];
  if (prefix === '$') {
    const length = Number(line);
    if (length === -1) return [null, next];
    if (buffer.length < next + length + 2) return null;
    return [buffer.subarray(next, next + length).toString('utf8'), next + length + 2];
  }
  if (prefix === '*') {
    const count = Number(line);
    if (count === -1) return [null, next];
    const items = [];
    let cursor = next;
    for (let i = 0; i < count; i += 1) {
      const parsed = parse(buffer, cursor);
      if (!parsed) return null;
      items.push(parsed[0]);
      cursor = parsed[1];
    }
    return [items, cursor];
  }
  throw new Error(`unexpected redis reply: ${prefix}`);
}

/** One command on one short-lived connection. */
export function redisCommand({ host, port = 6379, args, timeoutMs = 3000 }) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let buffer = Buffer.alloc(0);
    let settled = false;
    const timer = setTimeout(() => fail(new Error('redis timeout')), timeoutMs);

    function fail(error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    }
    function succeed(value) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.end();
      resolve(value);
    }

    socket.on('error', fail);
    socket.on('connect', () => socket.write(encode(args)));
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      try {
        const parsed = parse(buffer);
        if (parsed) succeed(parsed[0]);
      } catch (error) {
        fail(error);
      }
    });
  });
}
