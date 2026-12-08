const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const env = require('../src/config/env');

let server;
let baseUrl;

function httpRequest(path, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      { method, headers },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, headers: res.headers, raw, json });
        });
      }
    );
    req.on('error', reject);
    if (body !== undefined) {
      req.write(body);
    }
    req.end();
  });
}

describe('Stage 1 — Backend Foundation & Express 5 Middleware', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns degraded 503 payload when DB is disconnected and includes security headers', async () => {
    const res = await httpRequest('/api/health');
    assert.equal(res.status, 503);
    assert.equal(res.json.status, 'degraded');
    assert.equal(res.json.service, 'sahulat-platform-api');
    assert.equal(res.json.database.connected, false);
    assert.equal(res.json.database.state, 'disconnected');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-frame-options'], 'DENY');
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('returns 404 JSON with NOT_FOUND code for unknown endpoints', async () => {
    const res = await httpRequest('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.json.code, 'NOT_FOUND');
    assert.match(res.json.message, /Endpoint not found/);
  });

  it('allows configured CLIENT_URL origin via CORS', async () => {
    const allowedOrigin = env.primaryClientUrl;
    const res = await httpRequest('/api/health', {
      headers: { Origin: allowedOrigin },
    });
    assert.equal(res.status, 503);
    assert.equal(res.headers['access-control-allow-origin'], allowedOrigin);
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('blocks unauthorized origins via CORS with 403 CORS_FORBIDDEN', async () => {
    const res = await httpRequest('/api/health', {
      headers: { Origin: 'http://unauthorized-origin.example' },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.code, 'CORS_FORBIDDEN');
  });

  it('returns 400 INVALID_JSON on malformed JSON request body', async () => {
    const res = await httpRequest('/api/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.code, 'INVALID_JSON');
  });
});
