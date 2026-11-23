import { httpCall } from './http.js';

/** A book, as BookOverflow returns it. */
export interface BookSuggestion {
  name: string;
  edition: string;
  format: string;
  authors: string[];
}

/** Where AppA's two services are. */
export interface AppAConfig {
  /** BookOverflow's base URL, for example "http://bookoverflow:8080". */
  bookOverflowUrl: string;
  /** AliceMessager's base URL, for example "http://alicemessager:8080". */
  aliceMessagerUrl: string;
}

/** The reply from AliceMessager: its status, and the message in its body. */
export interface ConfigReply {
  status: number;
  message: string;
}

/** AppA, an HTTP client. It calls BookOverflow to recommend a book, and AliceMessager to load its config. */
export class AppA {
  constructor(private readonly config: AppAConfig) {}

  /** Asks BookOverflow for a book for the reader's email. */
  async recommendBook(email: string): Promise<BookSuggestion> {
    const url = new URL(`${this.config.bookOverflowUrl}/BookOverflow/suggestion`);
    url.searchParams.set('email', email);
    const reply = await httpCall(url, 'GET', { Accept: 'application/json' });
    if (reply.status !== 200) {
      throw new Error(`BookOverflow responded ${reply.status}`);
    }
    return JSON.parse(reply.body) as BookSuggestion;
  }

  /** Asks AliceMessager for its config. After a recommendation, the app sends "Hello". Otherwise it sends no body. */
  async loadConfig(afterRecommendation: boolean): Promise<ConfigReply> {
    const url = new URL(`${this.config.aliceMessagerUrl}/AliceMessager/config`);
    const reply = afterRecommendation
      ? await httpCall(url, 'POST', { Accept: 'application/json', 'Content-Type': 'application/json' }, JSON.stringify({ message: 'Hello' }))
      : await httpCall(url, 'POST', { Accept: 'application/json' });
    return { status: reply.status, message: (JSON.parse(reply.body) as { message: string }).message };
  }
}
