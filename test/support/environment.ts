/** The Collector's URL, as the wrapper started it. Read here, not looked up, because Docker is not reachable inside Jest. */
export function collectorUrlFromEnvironment(): string {
  const value = process.env.TEST_COLLECTOR_URL;
  if (!value) {
    throw new Error('TEST_COLLECTOR_URL is not set: run the tests with npm test, which starts the Collector first.');
  }
  return value;
}
