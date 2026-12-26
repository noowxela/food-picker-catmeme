#!/usr/bin/env node
// Verification scaffolding: in-memory stand-in for the food-picker backend (/v1/restaurants...).
// Used because the box has no MongoDB and the live Render API sits behind a Cloudflare challenge.
// Usage: node mock-api.mjs <port> <request-log.jsonl>
import { createServer } from 'node:http';
import fs from 'node:fs';
const [portArg, logFile] = process.argv.slice(2);
const port = Number(portArg || 4341);
const seed = [
  ['Nasi Lemak Antarabangsa', 'Jalan Raja Muda, Kampung Baru', 'Malay'],
  ['Restoran Kin Kin', 'Jalan Dewan Sultan Sulaiman, Chow Kit', 'Noodle'],
  ['Village Park Restaurant', 'Jalan SS21/37, Damansara Utama', 'Malay'],
  ['Madras Lane Curry Mee', 'Petaling Street, Chinatown', 'Noodle'],
  ['Sushi Zanmai', 'Pavilion KL, Bukit Bintang', 'Japanese'],
  ['Devi\'s Corner', 'Jalan Tengkat Tong Shin, Bukit Bintang', 'Indian'],
].map(([name, address, category], i) => ({ _id: `r${i + 1}`, id: `r${i + 1}`, name, address, category }));
let history = [{ bookingDate: '2026-12-20T04:00:00.000Z', restaurant: { id: 'r2', name: 'Restoran Kin Kin', category: 'Noodle' } }];
const send = (res, code, body) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'access-control-allow-headers': '*' });
  res.end(body === undefined ? '' : JSON.stringify(body));
};
createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (logFile) fs.appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), method: req.method, path: url.pathname, query: url.search }) + '\n');
  if (req.method === 'OPTIONS') return send(res, 204);
  const p = url.pathname.replace(/\/+$/, '');
  if (req.method === 'GET' && p === '/v1/restaurants/randomRestaurants') {
    const f = (k) => (url.searchParams.get(k) || '').toLowerCase();
    const results = seed.filter((r) => r.name.toLowerCase().includes(f('name')) && r.address.toLowerCase().includes(f('address')) && r.category.toLowerCase().includes(f('category')));
    return send(res, 200, { total: results.length, results });
  }
  if (req.method === 'GET' && p === '/v1/restaurants/restaurantHistory') return send(res, 200, history);
  const choose = p.match(/^\/v1\/restaurants\/chooseVisit\/(.+)$/);
  if (req.method === 'POST' && choose) {
    const r = seed.find((x) => x.id === choose[1]);
    if (!r) return send(res, 404, { message: 'not found' });
    history = [{ bookingDate: new Date().toISOString(), restaurant: { id: r.id, name: r.name, category: r.category } }, ...history];
    return send(res, 200, { ok: true });
  }
  if (req.method === 'GET' && p === '/v1/restaurants') {
    const f = (k) => (url.searchParams.get(k) || '').toLowerCase();
    const results = seed.filter((r) => r.name.toLowerCase().includes(f('name')) && r.address.toLowerCase().includes(f('address')) && r.category.toLowerCase().includes(f('category')));
    return send(res, 200, { results, page: 1, limit: 10, totalPages: 1, totalResults: results.length });
  }
  const one = p.match(/^\/v1\/restaurants\/(.+)$/);
  if (req.method === 'GET' && one) {
    const r = seed.find((x) => x.id === one[1]);
    return r ? send(res, 200, r) : send(res, 404, { message: 'not found' });
  }
  if (['POST', 'PATCH', 'DELETE'].includes(req.method) && p.startsWith('/v1/restaurants')) return send(res, 401, { message: 'Please authenticate' });
  return send(res, 404, { message: 'not found' });
}).listen(port, '127.0.0.1', () => console.log(`mock food-picker API on http://127.0.0.1:${port}/v1/`));
