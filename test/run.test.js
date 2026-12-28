import test from 'node:test';
import assert from 'node:assert/strict';
import { runLocal, runRemote } from '../src/utils/run.js';

const fakeSsh = (result) => ({ execCommand: async () => result });

test('runLocal passes on exit code 0', () => {
    assert.doesNotThrow(() => runLocal('Build', 'exit 0', []));
});

test('runLocal throws on a non-zero exit code', () => {
    assert.throws(() => runLocal('Build', 'exit 3', []), /Build failed \(exit code 3\)/);
});

test('runRemote passes on exit code 0', async () => {
    await runRemote(fakeSsh({ code: 0, signal: null }), 'Release', 'true');
});

test('runRemote throws on a non-zero exit code', async () => {
    await assert.rejects(
        runRemote(fakeSsh({ code: 1, signal: null }), 'Release', 'false'),
        /Release failed \(exit code 1\)/
    );
});

test('runRemote throws when the command is killed or the connection drops', async () => {
    await assert.rejects(runRemote(fakeSsh({ code: null, signal: 'SIGKILL' }), 'Release', 'x'), /signal SIGKILL/);
    await assert.rejects(runRemote(fakeSsh({ code: null, signal: null }), 'Release', 'x'), /connection closed/);
});
