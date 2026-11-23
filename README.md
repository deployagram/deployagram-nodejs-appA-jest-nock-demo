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
