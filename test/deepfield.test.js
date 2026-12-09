// The Deep Field copy in public/deepfield/ is served through the fixed
// allowlist in src/web/server.js. These tests fail when the two diverge, or
// when the copy is not one consistent release of t11z/deepfield.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEEPFIELD_FILES } from '../src/web/server.js';

const DIR = fileURLToPath(new URL('../public/deepfield/', import.meta.url));

async function listFiles(dir, prefix = '') {
    const out = [];
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) out.push(...(await listFiles(path.join(dir, entry.name), rel)));
        else out.push(rel);
    }
    return out;
}

test('every file in public/deepfield/ is served, and every served file exists', async () => {
    assert.deepEqual((await listFiles(DIR)).sort(), [...DEEPFIELD_FILES].sort());
});

test('tokens.css carries the version that version.json names', async () => {
    const { version } = JSON.parse(await fs.readFile(path.join(DIR, 'version.json'), 'utf8'));
    const tokens = await fs.readFile(path.join(DIR, 'tokens.css'), 'utf8');
    assert.match(tokens, new RegExp(`--deepfield-version:\\s*"${version.replaceAll('.', '\\.')}"`));
});

test('index.html loads the Deep Field styles before its own', async () => {
    const html = await fs.readFile(fileURLToPath(new URL('../public/index.html', import.meta.url)), 'utf8');
    const order = ['/deepfield/tokens.css', '/deepfield/bundle.css', '/style.css'].map((href) => html.indexOf(`href="${href}"`));
    assert.ok(order.every((i) => i > 0), 'all three stylesheets are linked');
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'tokens, then bundle, then style.css');
});
