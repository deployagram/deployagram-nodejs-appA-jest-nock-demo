import { afterAll, afterEach, beforeAll, beforeEach, expect } from '@jest/globals';
import { createDeployagramSuite, defaultSuiteDependencies, type DeployagramSuiteOptions } from '@deployagram/core';
import { collectorUrlFromEnvironment } from './environment.js';

/**
 * The Jest adapter for @deployagram/core. The Collector is the one the wrapper started, so the suite is given its URL
 * rather than looking it up. The suite stops nothing: the wrapper stops the Collector at the end of the run.
 */
export function useDeployagram(options: DeployagramSuiteOptions) {
  const suite = createDeployagramSuite(options, {
    ...defaultSuiteDependencies,
    startEnvironment: async () => ({
      logger: { url: collectorUrlFromEnvironment(), source: 'url' },
      async stop() {},
    }),
  });

  beforeAll(() => suite.beforeAll(), 180_000);
  beforeEach(() => suite.beforeEach());
  afterEach(() => suite.afterEach(testNameWithoutSuite(options.name)));
  afterAll(() => suite.stop());

  return suite;
}

/** Jest's current test name is the describe name and the test name, joined by a space. The core marks "<suite>.<test>". */
function testNameWithoutSuite(suiteName: string): string {
  const fullName = expect.getState().currentTestName ?? '';
  const prefix = `${suiteName} `;
  return fullName.startsWith(prefix) ? fullName.slice(prefix.length) : fullName;
}
