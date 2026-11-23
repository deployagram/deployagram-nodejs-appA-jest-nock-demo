import nock from 'nock';
import { afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { AppA } from '../src/app-a.js';

const BOOK_OVERFLOW_URL = 'http://localhost:9101';
const ALICE_MESSAGER_URL = 'http://localhost:9102';
const EMAIL = 'reader@example.com';
const BOOK = {
  name: 'Refactoring',
  edition: '1st',
  format: 'paperback',
  authors: ['Fowler Martin', 'Beck Kent'],
};

describe('AppATest', () => {
  let app: AppA;

  beforeAll(() => {
    app = new AppA({ bookOverflowUrl: BOOK_OVERFLOW_URL, aliceMessagerUrl: ALICE_MESSAGER_URL });
  });

  afterEach(() => {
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

  // Given: BookOverflow has a book for the reader. The request is for JSON, with the email in the query.
  function givenBookOverflowRecommendsABook(queries: string[]): void {
    nock(BOOK_OVERFLOW_URL)
      .get('/BookOverflow/suggestion')
      .query(true)
      .reply(function (uri) {
        queries.push(uri);
        return [200, BOOK, { 'Content-Type': 'application/json' }];
      });
  }

  // Given: AliceMessager answers Hello with World.
  function givenAliceMessagerAnswersHelloWithWorld(bodies: unknown[]): void {
    nock(ALICE_MESSAGER_URL)
      .post('/AliceMessager/config')
      .reply(function (_uri, body) {
        bodies.push(body);
        return [200, { message: 'World' }, { 'Content-Type': 'application/json' }];
      });
  }

  // Given: AliceMessager answers anything else, including an empty payload, with 400.
  function givenAliceMessagerIsSomeoneThere(bodies: unknown[]): void {
    nock(ALICE_MESSAGER_URL)
      .post('/AliceMessager/config')
      .reply(function (_uri, body) {
        bodies.push(body);
        return [400, { message: 'Is someone there?' }, { 'Content-Type': 'application/json' }];
      });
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
