'use strict';

const http = require('http');

// Chaque port sert une réponse texte fixe, quel que soit le path ou la méthode.
// - Le port public (8080) est exposé par le reverse proxy Clever Cloud.
// - 9457 et 4598 ne sont joignables qu'à travers le Network Group (VPN WireGuard).
const LISTENERS = [
  { port: Number(process.env.PORT) || 8080, body: 'hello world' },
  { port: 9457, body: 't es sur un vpn' },
  { port: 4598, body: 't es encore sur un vpn mon pote !' },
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
