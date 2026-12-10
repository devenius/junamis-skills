import { Buffer } from 'node:buffer';

export function parseCookies(header = '') {
  const cookies = {};
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      cookies[name] = part.slice(index + 1).trim();
    }
  }
  return cookies;
}

export function readJson(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('invalid json'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function sendJson(res, status, body, headers = {}) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...headers });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

export function sendRaw(res, status, payload, contentType, headers = {}) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'content-type': contentType, ...headers });
  res.end(payload);
}

export function createRouter() {
  const routes = [];
  return {
    add(method, pattern, handler, options = {}) {
      const keys = [];
      const regex = new RegExp(
        `^${pattern.replace(/:[^/]+/g, (match) => {
          keys.push(match.slice(1));
          return '([^/]+)';
        })}/?$`,
      );
      routes.push({ method, regex, keys, handler, options: { auth: true, ...options } });
      return this;
    },
    match(method, pathname) {
      for (const route of routes) {
        if (route.method !== method) continue;
        const match = route.regex.exec(pathname);
        if (!match) continue;
        return {
          handler: route.handler,
          options: route.options,
          params: Object.fromEntries(route.keys.map((key, index) => [key, decodeURIComponent(match[index + 1])])),
        };
      }
      return null;
    },
  };
}

export function createLogger({ sink = process.stdout } = {}) {
  return (event) => sink.write(`${JSON.stringify(event)}\n`);
}
