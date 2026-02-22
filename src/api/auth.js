import http from 'http';
import fetch from 'node-fetch';
import open from 'open';
import { setConfig, getConfig } from '../utils/config.js';
import { log } from '../utils/logger.js';

const CALLBACK_PORT = 8788;
const CALLBACK_URL = `http://localhost:${CALLBACK_PORT}/callback`;
const AUTH_URL = 'https://threads.net/oauth/authorize';
const TOKEN_URL = 'https://graph.threads.net/oauth/access_token';
const LONG_TOKEN_URL = 'https://graph.threads.net/access_token';
const SCOPES = [
  'threads_basic',
  'threads_content_publish',
  'threads_manage_replies',
  'threads_read_replies',
  'threads_manage_insights',
].join(',');

export async function oauthLogin(appId, appSecret) {
  return new Promise((resolve, reject) => {
    // Start callback server
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, `http://localhost:${CALLBACK_PORT}`);
      if (url.pathname !== '/callback') return;

      const code = url.searchParams.get('code');
      const error = url.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body><h2>✓ Authenticated! You can close this tab.</h2></body></html>');
      server.close();

      if (error) return reject(new Error(`OAuth error: ${error}`));
      if (!code) return reject(new Error('No code in callback'));

      try {
        // Exchange code for short-lived token
        const tokenRes = await fetch(TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: appId,
            client_secret: appSecret,
            grant_type: 'authorization_code',
            redirect_uri: CALLBACK_URL,
            code,
          }).toString(),
        });
        const tokenData = await tokenRes.json();
        if (tokenData.error) throw new Error(tokenData.error_message || tokenData.error);

        // Exchange for long-lived token
        const longRes = await fetch(
          `${LONG_TOKEN_URL}?grant_type=th_exchange_token&client_secret=${appSecret}&access_token=${tokenData.access_token}`
        );
        const longData = await longRes.json();
        if (longData.error) throw new Error(longData.error.message || 'Long-lived token failed');

        resolve({
          access_token: longData.access_token,
          token_type: longData.token_type,
          expires_in: longData.expires_in,
          user_id: tokenData.user_id,
        });
      } catch (err) {
        reject(err);
      }
    });

    server.listen(CALLBACK_PORT, () => {
      const authUrl = `${AUTH_URL}?client_id=${appId}&redirect_uri=${encodeURIComponent(CALLBACK_URL)}&scope=${SCOPES}&response_type=code`;
      log.info(`Opening browser for authentication...`);
      log.dim(`Auth URL: ${authUrl}`);
      open(authUrl).catch(() => {
        log.warn('Could not open browser automatically.');
        log.info(`Open this URL manually:\n${authUrl}`);
      });
    });

    server.on('error', reject);
  });
}

export async function refreshToken(appSecret) {
  const { access_token } = getConfig();
  if (!access_token) throw new Error('No access token to refresh');

  const res = await fetch(
    `${LONG_TOKEN_URL}?grant_type=th_refresh_token&access_token=${access_token}`
  );
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || 'Refresh failed');

  const expiry = new Date(Date.now() + data.expires_in * 1000).toISOString();
  setConfig({ access_token: data.access_token, token_expiry: expiry });
  return data;
}
