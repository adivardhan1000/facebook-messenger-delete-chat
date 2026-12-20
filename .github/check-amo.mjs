import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync, appendFileSync } from 'node:fs';

const { version, browser_specific_settings: { gecko } } =
  JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const iat = Math.floor(Date.now() / 1000);
const payload = encode({ iss: process.env.WEB_EXT_API_KEY, jti: randomUUID(), iat, exp: iat + 120 });
const message = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + payload;
const signature = createHmac('sha256', process.env.WEB_EXT_API_SECRET).update(message).digest('base64url');
const url = `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(gecko.id)}/versions/${encodeURIComponent(version)}/`;
const response = await fetch(url, {
  headers: { Authorization: `JWT ${message}.${signature}` },
  redirect: 'error',
  signal: AbortSignal.timeout(30000)
});
if (response.status === 404 && process.env.RELEASE_MODE === 'submit') {
  appendFileSync(process.env.GITHUB_OUTPUT, 'upload=true\n');
} else {
  if (!response.ok) throw new Error(`Mozilla version lookup failed (HTTP ${response.status})`);
  const result = await response.json();
  if (result.version !== version || result.channel !== 'listed' || !result.file) {
    throw new Error('Expected a listed Mozilla version matching the manifest');
  }
  const status = `Mozilla already has listed version ${version} (file status: ${result.file.status}). Upload skipped.`;
  console.log(status);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, status + '\n');
}
