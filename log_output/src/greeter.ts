import { createServer } from 'node:http';

const version = process.env.GREETER_VERSION;
if (version !== '1' && version !== '2') throw new Error('Set GREETER_VERSION to 1 or 2');

createServer((request, response) => {
  if (request.url !== '/' || request.method !== 'GET') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(`Hello from version ${version}\n`);
}).listen(3000, '0.0.0.0');
