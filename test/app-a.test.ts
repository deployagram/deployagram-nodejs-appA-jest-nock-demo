import nock, { type Scope } from 'nock';
import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { DiagramLoggerClient } from '@deployagram/logger-client';
import { recordNock, type NockRecorder } from '@deployagram/nock';
import { AppA } from '../src/app-a.js';
import { useDeployagram } from './support/deployagram.js';

const BOOK_OVERFLOW_URL = 'http://localhost:9101';
const ALICE_MESSAGER_URL = 'http://localhost:9102';
/** The names the services have on the Deployagram diagram, as the Android demo names them. */
const BOOK_OVERFLOW_CALLEE = 'ORG_ctm_01m1j08sx96792d2tysabvyadp:BookOverflow';
const ALICE_MESSAGER_CALLEE = 'AliceMessager';
const EMAIL = 'reader@example.com';
const BOOK = {
  name: 'Refactoring',
  edition: '1st',
  format: 'paperback',
  authors: ['Fowler Martin', 'Beck Kent'],
};

describe('AppATest', () => {
  // Declared before the adapter, so in Jest it runs first: each recorder is flushed before the test's end is marked.
  afterEach(async () => {
    for (const recorder of recorders) await recorder.flush();
    for (const recorder of recorders) recorder.stop();
    recorders.length = 0;
    nock.cleanAll();
  });

  // The Collector is the one the wrapper started. The adapter marks each test's end on it.
  const deployagram = useDeployagram({ name: 'AppATest' });

  const recorders: NockRecorder[] = [];
  let logger: DiagramLoggerClient;
  let app: AppA;

  beforeAll(() => {
    logger = new DiagramLoggerClient({ baseUrl: deployagram.collectorUrl });
    app = new AppA({ bookOverflowUrl: BOOK_OVERFLOW_URL, aliceMessagerUrl: ALICE_MESSAGER_URL });
  });

  afterAll(() => {
    nock.cleanAll();
  });

  it('pressingLoadConfigAfterARecommendationSendsHelloAndShowsWorld', async () => {
    const bookOverflowQueries: string[] = [];
    const aliceMessagerBodies: unknown[] = [];
    givenBookOverflowRecommendsABook(bookOverflowQueries);
    givenAliceMessagerAnswersHelloWithWorld(aliceMessagerBodies);

    const suggestion = await whenAReaderAsksForABook();
    const reply = await whenLoadConfigIsPressed(true);

    thenTheReaderGetsTheBook(suggestion);
    thenBookOverflowWasAskedForTheEmail(bookOverflowQueries);
    thenTheReplyIsWorld(reply);
    thenAliceMessagerWasSentHello(aliceMessagerBodies);
  });

  it('pressingLoadConfigWithNoRecommendationSendsAnEmptyPayloadAndShowsTheReply', async () => {
    const aliceMessagerBodies: unknown[] = [];
    givenAliceMessagerIsSomeoneThere(aliceMessagerBodies);

    const reply = await whenLoadConfigIsPressed(false);

    thenTheReplyIsSomeoneThere(reply);
    thenAliceMessagerWasSentAnEmptyPayload(aliceMessagerBodies);
  });

  // Given: BookOverflow has a book for the reader. Each service has its own Nock scope, with its own recorder, so
  // each call is recorded under the right callee.
  function givenBookOverflowRecommendsABook(queries: string[]): void {
    const scope = nock(BOOK_OVERFLOW_URL)
      .get('/BookOverflow/suggestion')
      .query(true)
      .reply(function (uri) {
        queries.push(uri);
        return [200, BOOK, { 'Content-Type': 'application/json' }];
      });
    recordScope(scope, BOOK_OVERFLOW_CALLEE);
  }

  // Given: AliceMessager answers Hello with World.
  function givenAliceMessagerAnswersHelloWithWorld(bodies: unknown[]): void {
    const scope = nock(ALICE_MESSAGER_URL)
      .post('/AliceMessager/config')
      .reply(function (_uri, body) {
        bodies.push(body);
        return [200, { message: 'World' }, { 'Content-Type': 'application/json' }];
      });
    recordScope(scope, ALICE_MESSAGER_CALLEE);
  }

  // Given: AliceMessager answers anything else, including an empty payload, with 400.
  function givenAliceMessagerIsSomeoneThere(bodies: unknown[]): void {
    const scope = nock(ALICE_MESSAGER_URL)
      .post('/AliceMessager/config')
      .reply(function (_uri, body) {
        bodies.push(body);
        return [400, { message: 'Is someone there?' }, { 'Content-Type': 'application/json' }];
      });
    recordScope(scope, ALICE_MESSAGER_CALLEE);
  }

  // Records one service's calls to the Collector, under the app's name and the service's callee name.
  function recordScope(scope: Scope, callee: string): void {
    recorders.push(recordNock(scope, { logger, caller: 'AliceA', callee }));
  }

  // When: a reader asks BookOverflow for a book, with an email.
  async function whenAReaderAsksForABook() {
    return app.recommendBook(EMAIL);
  }

  // When: Load Config is pressed. The app sends Hello only after a recommendation, and an empty payload otherwise.
  async function whenLoadConfigIsPressed(afterRecommendation: boolean) {
    return app.loadConfig(afterRecommendation);
  }

  // Then: the reader gets the book back.
  function thenTheReaderGetsTheBook(suggestion: unknown): void {
    expect(suggestion).toEqual(BOOK);
  }

  // Then: BookOverflow was asked for a book for the reader's email, and for nothing else.
  function thenBookOverflowWasAskedForTheEmail(queries: string[]): void {
    expect(queries).toHaveLength(1);
    expect(queries[0]).toContain(`/BookOverflow/suggestion?email=${encodeURIComponent(EMAIL)}`);
  }

  // Then: the reply is World, from a 200.
  function thenTheReplyIsWorld(reply: { status: number; message: string }): void {
    expect(reply).toEqual({ status: 200, message: 'World' });
  }

  // Then: AliceMessager was sent Hello.
  function thenAliceMessagerWasSentHello(bodies: unknown[]): void {
    expect(bodies).toEqual([{ message: 'Hello' }]);
  }

  // Then: the reply is the reply to an empty payload, from a 400.
  function thenTheReplyIsSomeoneThere(reply: { status: number; message: string }): void {
    expect(reply).toEqual({ status: 400, message: 'Is someone there?' });
  }

  // Then: AliceMessager was sent no body at all.
  function thenAliceMessagerWasSentAnEmptyPayload(bodies: unknown[]): void {
    expect(bodies).toEqual(['']);
  }
});
