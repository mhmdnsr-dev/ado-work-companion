/**
 * An https address in front of the test server, for WebKit: it refuses secure
 * cookies on http, even on this machine. The certificate is made for each run.
 * Usage: node https-door.mjs <server port> <https port>
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [serverPort, httpsPort] = process.argv.slice(2).map(Number);

const folder = mkdtempSync(join(tmpdir(), 'e2e-https-'));
const [key, cert] = [join(folder, 'key.pem'), join(folder, 'cert.pem')];
const command =
  `req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=127.0.0.1 -keyout ${key} -out ${cert}`.split(
    ' ',
  );
execFileSync('openssl', command, { stdio: 'ignore' });
const pair = { key: readFileSync(key), cert: readFileSync(cert) };
rmSync(folder, { recursive: true });

createServer(pair, (incoming, outgoing) => {
  const passed = request(
    {
      host: '127.0.0.1',
      port: serverPort,
      path: incoming.url,
      method: incoming.method,
      headers: { ...incoming.headers, 'x-forwarded-proto': 'https' },
    },
    (answer) => {
      outgoing.writeHead(answer.statusCode, answer.headers);
      answer.pipe(outgoing);
    },
  );
  passed.on('error', () => outgoing.destroy());
  incoming.pipe(passed);
}).listen(httpsPort, '127.0.0.1');
