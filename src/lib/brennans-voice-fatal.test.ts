/* The voice codes are fatal in validate-pack (Wave 6c): one served finding fails the run. */
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const PACK = resolve('static/shared/packs/brennans-new-orleans.v1.oothouse.json');
const run = (edit: (house: any) => void) => {
	const dir = mkdtempSync(join(tmpdir(), 'voice-'));
	const pack = JSON.parse(readFileSync(PACK, 'utf8'));
	edit(pack.house);
	writeFileSync(join(dir, 'pack.json'), JSON.stringify(pack));
	const r = spawnSync(process.execPath, [resolve('tools/house/validate-pack.mjs'), '--file', join(dir, 'pack.json')], { encoding: 'utf8', maxBuffer: 1 << 26 });
	rmSync(dir, { recursive: true, force: true });
	return r;
};

describe('the voice codes in validate-pack', () => {
	it('finds none in the shipped pack', () => {
		expect(run(() => {}).stderr).not.toContain('FATAL voice');
	}, 120_000);
	it('fails on one served finding', () => {
		const r = run((h) => {
			const wine = h.wines.find((w: any) => w.lines?.value?.s20 && !/^Past /.test(w.section ?? ''));
			wine.lines.value.s20 = 'I serve it for you at 46°F.';
		});
		expect(r.status).not.toBe(0);
		expect(r.stderr).toMatch(/FATAL voice: wines .*: degree/);
	}, 120_000);
});
