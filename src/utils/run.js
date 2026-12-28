import { spawnSync } from 'child_process';

/** Run a local command with inherited stdio. Throws if it does not exit with code 0. */
export function runLocal(label, command, args, options = {}) {
    const res = spawnSync(command, args, { stdio: 'inherit', shell: true, ...options });
    if (res.error) throw new Error(`${label} failed: ${res.error.message}`);
    if (res.status !== 0) throw new Error(`${label} failed (${describeExit(res.status, res.signal)})`);
}

/** Run a command over SSH, streaming its output. Throws if it does not exit with code 0. */
export async function runRemote(ssh, label, command) {
    const res = await ssh.execCommand(command, {
        onStdout: (chunk) => process.stdout.write(chunk.toString('utf8')),
        onStderr: (chunk) => process.stderr.write(chunk.toString('utf8'))
    });
    if (res.code !== 0) throw new Error(`${label} failed (${describeExit(res.code, res.signal)})`);
}

function describeExit(code, signal) {
    if (signal) return `signal ${signal}`;
    return code === null || code === undefined ? 'connection closed' : `exit code ${code}`;
}
