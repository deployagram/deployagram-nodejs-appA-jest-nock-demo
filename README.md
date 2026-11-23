# Node.js AppA demo (Jest, Nock)

AppA is an HTTP **client**. It calls two services: BookOverflow, to recommend a book for an email address, and
AliceMessager, to load its config. It is the Node.js counterpart of the Android demo, and uses the same service
names. Its tests use Jest and Nock, which stub each service with its own scope.

## The application

- `recommendBook(email)` calls `GET /BookOverflow/suggestion?email=…` and returns the book.
- `loadConfig(afterRecommendation)` calls `POST /AliceMessager/config`. After a recommendation it sends
  `{"message":"Hello"}`, and it sends no body otherwise.

AppA uses Node's `http` module, not `fetch`. Nock 14 stubs `http`, and it runs under Jest's CommonJS mode.

## Tests

```bash
npm install
npm test
```

Each service is a Nock scope. The tests check the book, the requests sent and the replies.

The Collector records the two services' calls in the order they happened. That needs `@deployagram/nock` 1.0.1 or later:
version 1.0.0 records each service's calls on its own queue, so the calls can interleave on the diagram.

## Licence

The tests need a Deployagram licence. The licence is not in this repository. Get your own at [deployagram.com](https://deployagram.com), then put these two local files in this folder. Git ignores both:

- `.env` with `DEPLOYAGRAM_LICENSE_KEY=<your key>`, and the cloud credentials if the tests use them
- `.deployagram`, the licence file that comes with your key

Without a licence the Proxy or Collector stops at start-up, and the tests fail.
