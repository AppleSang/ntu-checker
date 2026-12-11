import { config } from './config.js';

export function casServiceUrl() {
  const url = new URL(config.listUrl);
  url.search = '';
  url.hash = '';
  return url.href;
}

export function casLoginUrl() {
  const base = String(config.casBase || 'https://sso.ntu.edu.vn').replace(/\/+$/, '');
  return `${base}/cas/login?service=${encodeURIComponent(casServiceUrl())}`;
}
