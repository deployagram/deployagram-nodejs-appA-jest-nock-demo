import { spawn } from 'node:child_process';
import { startDeployagramEnvironment, stopDeployagramEnvironment } from '@deployagram/environment';

/**
 * Finds or starts the Collector, runs the command with its URL in the environment, and stops it at the end only if
 * this run started it. Jest runs in a sandbox that cannot use Docker, so the tests read the URL from here.
 *
 * Usage: node --import tsx test/with-collector.ts <command> [arguments]
 */
const [command, ...args] = process.argv.slice(2);
if (!command) {
  throw new Error('Usage: node --import tsx test/with-collector.ts <command> [arguments]');
}

const deployagram = await startDeployagramEnvironment({ proxy: false });
try {
  const exitCode = await new Promise<number>((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      env: { ...process.env, TEST_COLLECTOR_URL: deployagram.logger.url },
    });
    child.on('error', reject);
    child.on('exit', (code) => resolve(code ?? 1));
  });
  process.exitCode = exitCode;
} finally {
  await stopDeployagramEnvironment();
}
