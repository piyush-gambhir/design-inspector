#!/usr/bin/env node
// Pre-flight check for a Chrome Web Store MV3 ZIP package before upload.
// Usage: node verify-cws-zip.mjs <zip-path> [package-json-path]

import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const MAX_ZIP_BYTES = 100 * 1024 * 1024;
const LOCALHOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/i;
const CWS_VERSION_RE = /^\d+(\.\d+){0,3}$/;

const [, , zipArg, pkgArg] = process.argv;
if (!zipArg) {
  console.error('Usage: node verify-cws-zip.mjs <zip-path> [package-json-path]');
  process.exit(2);
}

const zipPath = path.resolve(zipArg);
if (!existsSync(zipPath)) {
  console.error(`ZIP not found: ${zipPath}`);
  process.exit(1);
}

const errors = [];
const warnings = [];

const sizeBytes = statSync(zipPath).size;
if (sizeBytes === 0) errors.push('ZIP file is empty.');
if (sizeBytes > MAX_ZIP_BYTES) {
  errors.push(`ZIP size ${(sizeBytes / 1024 / 1024).toFixed(1)} MB exceeds 100 MB limit.`);
}

const entries = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
  .split(/\r?\n/)
  .filter(Boolean);
const entrySet = new Set(entries);

if (!entrySet.has('manifest.json')) {
  console.error('ZIP does not contain a root manifest.json.');
  process.exit(1);
}

const manifestRaw = execFileSync('unzip', ['-p', zipPath, 'manifest.json'], { encoding: 'utf8' });
let manifest;
try {
  manifest = JSON.parse(manifestRaw);
} catch (err) {
  console.error(`manifest.json is not valid JSON: ${err.message}`);
  process.exit(1);
}

if (manifest.manifest_version !== 3) {
  errors.push(`Expected manifest_version 3, got ${JSON.stringify(manifest.manifest_version)}.`);
}

if (!manifest.name || !String(manifest.name).trim()) {
  errors.push('manifest.name is missing or empty.');
}

if (!manifest.description || !String(manifest.description).trim()) {
  errors.push('manifest.description is missing or empty.');
} else if (String(manifest.description).length > 132) {
  errors.push(`manifest.description is ${String(manifest.description).length} chars (CWS limit is 132).`);
}

if (!manifest.version || !CWS_VERSION_RE.test(String(manifest.version))) {
  errors.push(`manifest.version "${manifest.version}" is not a valid CWS version (1 to 4 dot-separated integers).`);
}

if (pkgArg) {
  const pkgPath = path.resolve(pkgArg);
  if (!existsSync(pkgPath)) {
    errors.push(`package.json not found at ${pkgPath}.`);
  } else {
    const pkgVersion = JSON.parse(readFileSync(pkgPath, 'utf8')).version;
    if (pkgVersion && manifest.version !== pkgVersion) {
      errors.push(`manifest.version (${manifest.version}) does not match package.json version (${pkgVersion}).`);
    }
  }
}

const icon128 = manifest.icons?.['128'] ?? manifest.icons?.[128];
if (!icon128) {
  errors.push('manifest.icons["128"] is missing (CWS requires a 128x128 icon).');
} else {
  const normalized = String(icon128).replace(/^\/+/, '');
  if (!entrySet.has(normalized)) {
    errors.push(`Declared 128px icon "${normalized}" is not present in the ZIP.`);
  }
}

if (manifest.browser_specific_settings) {
  errors.push('manifest.browser_specific_settings should be stripped from Chrome builds.');
}

const hostPatterns = [
  ...(manifest.host_permissions ?? []),
  ...(manifest.content_scripts ?? []).flatMap((cs) => cs.matches ?? []),
];
for (const pattern of hostPatterns) {
  if (LOCALHOST_RE.test(String(pattern))) {
    errors.push(`Localhost host pattern leaked into production manifest: ${pattern}`);
  }
}

const cspPages = manifest.content_security_policy?.extension_pages ?? '';
if (/unsafe-eval/i.test(cspPages)) {
  errors.push('content_security_policy.extension_pages must not include unsafe-eval.');
}
if (/https?:\/\//i.test(cspPages)) {
  errors.push('content_security_policy.extension_pages must not reference remote origins.');
}

const permissions = manifest.permissions ?? [];
const hostPermissions = manifest.host_permissions ?? [];
const optionalHostPermissions = manifest.optional_host_permissions ?? [];

for (const sensitive of ['debugger', 'cookies']) {
  if (permissions.includes(sensitive)) {
    warnings.push(`Sensitive permission "${sensitive}" declared (triggers manual CWS review).`);
  }
}
if (hostPermissions.includes('<all_urls>') || hostPermissions.includes('*://*/*')) {
  warnings.push('Broad host_permissions declared (triggers manual CWS review).');
}

const summaryLines = [
  `### Chrome Web Store Pre-Flight Check`,
  `- **Package:** \`${path.basename(zipPath)}\` (${(sizeBytes / 1024).toFixed(1)} KB, ${entries.length} files)`,
  `- **Extension:** ${manifest.name ?? '(unnamed)'} \`v${manifest.version ?? '?'}\` (MV${manifest.manifest_version ?? '?'})`,
  `- **Permissions:** ${permissions.length ? permissions.map((p) => `\`${p}\``).join(', ') : 'none'}`,
  `- **Host permissions:** ${hostPermissions.length ? hostPermissions.map((p) => `\`${p}\``).join(', ') : 'none'}`,
  `- **Optional host permissions:** ${optionalHostPermissions.length ? optionalHostPermissions.map((p) => `\`${p}\``).join(', ') : 'none'}`,
];

if (warnings.length) {
  summaryLines.push(`- **Review notes:** ${warnings.join(' ')}`);
}

console.log(summaryLines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summaryLines.join('\n')}\n\n`);
}

for (const w of warnings) {
  console.warn(`::warning::${w}`);
}

if (errors.length) {
  for (const e of errors) {
    console.error(`::error::${e}`);
  }
  process.exit(1);
}

console.log('CWS pre-flight check passed.');
