import fetch from 'node-fetch';
import { getToken } from '../utils/config.js';
import { log } from '../utils/logger.js';

const BASE_URL = 'https://graph.threads.net/v1.0';

export async function api(path, options = {}) {
  const token = getToken();
  if (!token) {
    log.error('No access token found. Run: threads auth login');
    process.exit(1);
  }

  const { method = 'GET', body, params = {} } = options;

  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('access_token', token);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  const fetchOptions = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };

  if (body && method !== 'GET') {
    fetchOptions.body = JSON.stringify(body);
  }

  const res = await fetch(url.toString(), fetchOptions);
  const data = await res.json();

  if (!res.ok || data.error) {
    const err = data.error || { message: `HTTP ${res.status}` };
    throw new Error(`Threads API error: ${err.message} (code: ${err.code ?? res.status})`);
  }

  return data;
}

export async function apiPost(path, body = {}) {
  const token = getToken();
  if (!token) {
    log.error('No access token found. Run: threads auth login');
    process.exit(1);
  }

  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('access_token', token);

  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body).toString(),
  });

  const data = await res.json();

  if (!res.ok || data.error) {
    const err = data.error || { message: `HTTP ${res.status}` };
    throw new Error(`Threads API error: ${err.message} (code: ${err.code ?? res.status})`);
  }

  return data;
}
