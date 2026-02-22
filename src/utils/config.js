import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const CONFIG_DIR = join(homedir(), '.threads-cli');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

function ensureDir() {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

export function getConfig() {
  ensureDir();
  if (!existsSync(CONFIG_FILE)) return {};
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
  } catch {
    return {};
  }
}

export function setConfig(data) {
  ensureDir();
  const current = getConfig();
  const updated = { ...current, ...data };
  writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2));
  return updated;
}

export function clearConfig() {
  ensureDir();
  writeFileSync(CONFIG_FILE, JSON.stringify({}, null, 2));
}

export function getToken() {
  return getConfig().access_token;
}

export function getUserId() {
  return getConfig().user_id;
}
