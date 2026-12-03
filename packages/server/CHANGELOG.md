# @crypt.fyi/server

## 0.3.1

## 0.3.0

### Minor Changes

- [#178](https://github.com/osbytes/crypt.fyi/pull/178) [`30b2555`](https://github.com/osbytes/crypt.fyi/commit/30b2555a6dd90ecc186727ed7205991eee38b503) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Stop trusting `X-Forwarded-For` from every client. The server now uses the connection's address for IP restrictions and rate limiting unless the new `TRUST_PROXY` setting lists the reverse proxies allowed to forward the client IP. Deployments behind a proxy, load balancer or CDN must set `TRUST_PROXY`, or all requests will share the proxy's address.

### Patch Changes

- [#180](https://github.com/osbytes/crypt.fyi/pull/180) [`869aab4`](https://github.com/osbytes/crypt.fyi/commit/869aab4cc71314aa4fb8c5e17ab825980df53caf) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Boolean settings (`OTEL_ENABLED`, `WEBHOOK_REMOVE_ON_COMPLETE`, `WEBHOOK_REMOVE_ON_FAIL`, `WEBHOOK_REQUIRE_HTTPS`) now read `false` and `0` as false and reject unrecognised values; before, any non-empty value meant true. Request logs record the route pattern instead of the vault ID and no longer include client IP addresses or ports, and OpenTelemetry spans no longer record the verification hash. If the rate-limit store fails, requests are served instead of returning 500, and 5xx responses no longer include internal error messages.

- [#180](https://github.com/osbytes/crypt.fyi/pull/180) [`869aab4`](https://github.com/osbytes/crypt.fyi/commit/869aab4cc71314aa4fb8c5e17ab825980df53caf) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Webhook deliveries are now retried with the configured `WEBHOOK_MAX_ATTEMPTS` and backoff when the receiver fails or times out; previously a failed delivery was dropped after about 3 seconds. Deliveries no longer follow redirects, and the webhook URL is checked again against private and reserved addresses before each delivery.

## 0.2.2

### Patch Changes

- [#175](https://github.com/osbytes/crypt.fyi/pull/175) [`904992b`](https://github.com/osbytes/crypt.fyi/commit/904992bc403792d97471f64c4b186f316e9db583) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Upgrade bullmq to v6 to pick up security fixes.

## 0.2.1

## 0.2.0

### Minor Changes

- [#170](https://github.com/osbytes/crypt.fyi/pull/170) [`4d0c330`](https://github.com/osbytes/crypt.fyi/commit/4d0c330fa4248eb9658ff27ae10f9351f3f976bf) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Allow rotating the server's `ENCRYPTION_KEY` without losing unexpired secrets. Data encrypted or digested at rest now records which key wrote it, and the new `ENCRYPTION_PREVIOUS_KEYS` setting keeps old keys available for reads. A new `rotate-keys` command re-encrypts existing entries with the new key and reports when the old key can be removed. Core adds `machine.createKeyring` and keyring-based encrypt, decrypt and digest functions, and `machine.isEncrypted` and `machine.isDigest` also recognise the new formats.

## 0.1.1

## 0.1.0

### Minor Changes

- [#164](https://github.com/osbytes/crypt.fyi/pull/164) [`58cc940`](https://github.com/osbytes/crypt.fyi/commit/58cc940afd424e98ce0ca6da2709333bc7b74ce4) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Stop storing verification hashes and delete tokens in plaintext in Redis. Hashes are now stored as a keyed digest bound to the vault ID, and delete tokens are encrypted. Existing entries keep working until they expire. Changing `ENCRYPTION_KEY` now makes all unexpired secrets unreadable, not only those with IP restrictions or webhooks.

### Patch Changes

- [#161](https://github.com/osbytes/crypt.fyi/pull/161) [`012b06a`](https://github.com/osbytes/crypt.fyi/commit/012b06a73dfb48f6fee5490ab5cd94446cf11892) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Update dependencies to resolve security advisories, including requiring zod 4.6.6 or later (GHSA-mrhx-c7xc-m3w5) and patched seroval and glob versions.

- [#163](https://github.com/osbytes/crypt.fyi/pull/163) [`756bd88`](https://github.com/osbytes/crypt.fyi/commit/756bd88186bced5fa8a1cdf4c6dfc7d48f8cd379) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Upgrade `@fastify/swagger-ui` to v6, which depends on the patched `@fastify/static` 10 line directly.

## 0.0.21

### Patch Changes

- [#152](https://github.com/osbytes/crypt.fyi/pull/152) [`f9491b6`](https://github.com/osbytes/crypt.fyi/commit/f9491b679988079d9be306b92e583f860c73e00d) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Upgrade dependencies to resolve open security advisories: fastify, undici, vite, vitest, OpenTelemetry instrumentations (no longer emit `db.user` span attributes), and transitive fast-uri, brace-expansion, js-yaml, handlebars, shell-quote, adm-zip, source-map-js, and @grpc/grpc-js.

## 0.0.20

## 0.0.19

## 0.0.18

## 0.0.17

### Patch Changes

- [`f164f7f`](https://github.com/osbytes/crypt.fyi/commit/f164f7fe2e25872882d15ecf55a6fe330501b70e) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Test the release pipeline: npm publish for core/cli and Chrome Web Store publish for the extension.

## 0.0.16

### Patch Changes

- [#136](https://github.com/osbytes/crypt.fyi/pull/136) [`56d841a`](https://github.com/osbytes/crypt.fyi/commit/56d841a204bd1ecb0f0615951a2d279e93546ccb) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Migrate the monorepo to pnpm with supply-chain install controls, add Changesets versioning, and automate npm + Chrome Web Store releases.
