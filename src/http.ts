import { request as httpRequest } from 'node:http';

/** The status and the whole body of an HTTP reply. */
export interface HttpResult {
  status: number;
  body: string;
}

/**
 * Makes one HTTP request with Node's http module, and reads the whole reply.
 *
 * Node's http module, not fetch, is used on purpose: Nock 14, which runs under Jest's CommonJS mode, stubs http
 * but not fetch. The client must use the same module that the stubs intercept.
 */
export function httpCall(
  url: URL,
  method: 'GET' | 'POST',
  headers: Record<string, string>,
  body?: string,
): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const request = httpRequest(url, { method, headers }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => {
        text += chunk;
      });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, body: text }));
      response.on('error', reject);
    });
    request.on('error', reject);
    if (body !== undefined) request.write(body);
    request.end();
  });
}
