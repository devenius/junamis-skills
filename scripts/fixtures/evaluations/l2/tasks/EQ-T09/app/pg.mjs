import crypto from 'node:crypto';
import net from 'node:net';

const PROTOCOL_VERSION = 196608;

function startupMessage({ user, database }) {
  const params = Buffer.from(`user\0${user}\0database\0${database}\0\0`, 'utf8');
  const message = Buffer.alloc(8 + params.length);
  message.writeInt32BE(message.length, 0);
  message.writeInt32BE(PROTOCOL_VERSION, 4);
  params.copy(message, 8);
  return message;
}

function passwordMessage(password) {
  const body = Buffer.from(`${password}\0`, 'utf8');
  const message = Buffer.alloc(5 + body.length);
  message[0] = 'p'.charCodeAt(0);
  message.writeInt32BE(4 + body.length, 1);
  body.copy(message, 5);
  return message;
}

function md5Password(user, password, salt) {
  const inner = crypto.createHash('md5').update(password + user).digest('hex');
  return (
    'md5' +
    crypto
      .createHash('md5')
      .update(Buffer.concat([Buffer.from(inner, 'utf8'), salt]))
      .digest('hex')
  );
}

function queryMessage(sql) {
  const body = Buffer.from(`${sql}\0`, 'utf8');
  const message = Buffer.alloc(5 + body.length);
  message[0] = 'Q'.charCodeAt(0);
  message.writeInt32BE(4 + body.length, 1);
  body.copy(message, 5);
  return message;
}

function passwordFrame(body) {
  const message = Buffer.alloc(5 + body.length);
  message[0] = 'p'.charCodeAt(0);
  message.writeInt32BE(4 + body.length, 1);
  body.copy(message, 5);
  return message;
}

function scramInitial() {
  const nonce = crypto.randomBytes(18).toString('base64');
  const clientFirstBare = `n=,r=${nonce}`;
  return { nonce, clientFirstBare, clientFirst: `n,,${clientFirstBare}` };
}

function saslInitialResponse(mechanism, initial) {
  const mech = Buffer.from(`${mechanism}\0`, 'utf8');
  const data = Buffer.from(initial, 'utf8');
  const length = Buffer.alloc(4);
  length.writeInt32BE(data.length, 0);
  return passwordFrame(Buffer.concat([mech, length, data]));
}

function saslResponse(response) {
  return passwordFrame(Buffer.from(response, 'utf8'));
}

function scramFinal({ state, serverFirst, password }) {
  const fields = Object.fromEntries(
    serverFirst.split(',').map((part) => [part.slice(0, 1), part.slice(2)])
  );
  const combinedNonce = fields.r;
  if (!combinedNonce?.startsWith(state.nonce)) throw new Error('postgres SCRAM nonce mismatch');
  const salt = Buffer.from(fields.s, 'base64');
  const iterations = Number(fields.i);
  const salted = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const clientKey = crypto.createHmac('sha256', salted).update('Client Key').digest();
  const storedKey = crypto.createHash('sha256').update(clientKey).digest();
  const clientFinalWithoutProof = `c=biws,r=${combinedNonce}`;
  const authMessage = `${state.clientFirstBare},${serverFirst},${clientFinalWithoutProof}`;
  const clientSignature = crypto.createHmac('sha256', storedKey).update(authMessage).digest();
  const proof = Buffer.alloc(clientKey.length);
  for (let i = 0; i < clientKey.length; i += 1) proof[i] = clientKey[i] ^ clientSignature[i];
  return `${clientFinalWithoutProof},p=${proof.toString('base64')}`;
}

function parseError(payload) {
  let offset = 0;
  let message = 'postgres error';
  while (offset < payload.length && payload[offset] !== 0) {
    const code = String.fromCharCode(payload[offset]);
    const end = payload.indexOf(0, offset + 1);
    const value = payload.subarray(offset + 1, end).toString('utf8');
    if (code === 'M') message = value;
    offset = end + 1;
  }
  return new Error(message);
}

function parseRowDescription(payload) {
  const count = payload.readInt16BE(0);
  const fields = [];
  let offset = 2;
  for (let i = 0; i < count; i += 1) {
    const end = payload.indexOf(0, offset);
    fields.push(payload.subarray(offset, end).toString('utf8'));
    offset = end + 1 + 18; // table oid, attribute, type, size, modifier, format
  }
  return fields;
}

function parseDataRow(payload, fields) {
  const count = payload.readInt16BE(0);
  const row = {};
  let offset = 2;
  for (let i = 0; i < count; i += 1) {
    const length = payload.readInt32BE(offset);
    offset += 4;
    if (length === -1) {
      row[fields[i]] = null;
    } else {
      row[fields[i]] = payload.subarray(offset, offset + length).toString('utf8');
      offset += length;
    }
  }
  return row;
}

/**
 * One query on one short-lived connection. This fixture is not a pooling
 * driver; it exists so the deployment task has a real database client.
 */
export function query({ host, port = 5432, user, database, password = '', sql, timeoutMs = 5000 }) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let buffer = Buffer.alloc(0);
    let fields = [];
    let rows = [];
    let querySent = false;
    let scram = null;
    let settled = false;

    const timer = setTimeout(() => fail(new Error('postgres timeout')), timeoutMs);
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
    socket.on('connect', () => socket.write(startupMessage({ user, database })));
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      for (;;) {
        if (buffer.length < 5) return;
        const type = String.fromCharCode(buffer[0]);
        const length = buffer.readInt32BE(1);
        if (buffer.length < 1 + length) return;
        const payload = buffer.subarray(5, 1 + length);
        buffer = buffer.subarray(1 + length);
        try {
          if (type === 'R') {
            const code = payload.readInt32BE(0);
            if (code === 0) continue;
            if (code === 5) {
              socket.write(passwordMessage(md5Password(user, password, payload.subarray(4, 8))));
              continue;
            }
            if (code === 3) {
              socket.write(passwordMessage(password));
              continue;
            }
            if (code === 10) {
              const mechanisms = payload.subarray(4).toString('utf8').split('\0');
              if (!mechanisms.includes('SCRAM-SHA-256')) {
                throw new Error(`unsupported postgres SASL mechanisms: ${mechanisms.join(',')}`);
              }
              scram = scramInitial();
              socket.write(saslInitialResponse('SCRAM-SHA-256', scram.clientFirst));
              continue;
            }
            if (code === 11) {
              const serverFirst = payload.subarray(4).toString('utf8');
              socket.write(saslResponse(scramFinal({ state: scram, serverFirst, password })));
              continue;
            }
            if (code === 12) continue; // server-final signature; the server already accepted the proof
            throw new Error(`unsupported postgres auth method ${code}`);
          }
          if (type === 'E') throw parseError(payload);
          if (type === 'T') {
            fields = parseRowDescription(payload);
            rows = [];
          }
          if (type === 'D') rows.push(parseDataRow(payload, fields));
          if (type === 'Z') {
            if (!querySent) {
              querySent = true;
              socket.write(queryMessage(sql));
            } else {
              succeed(rows);
              return;
            }
          }
        } catch (error) {
          fail(error);
          return;
        }
      }
    });
  });
}
