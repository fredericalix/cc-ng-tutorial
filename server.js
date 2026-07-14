'use strict';

const http = require('http');

// Each port serves a fixed text response, regardless of the path or method.
// - The public port (8080) is exposed by the Clever Cloud reverse proxy.
// - 9457 and 4598 are only reachable through the Network Group (WireGuard VPN).
const LISTENERS = [
  { port: Number(process.env.PORT) || 8080, body: 'hello world' },
  { port: 9457, body: 'you are on a VPN' },
  { port: 4598, body: 'you are still on a VPN, buddy!' },
];

for (const { port, body } of LISTENERS) {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(body);
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`Listening on 0.0.0.0:${port} -> "${body}"`);
  });
}
