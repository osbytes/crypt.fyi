# @crypt.fyi/cli

## 0.3.1

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.3.1

## 0.3.0

### Patch Changes

- [#178](https://github.com/osbytes/crypt.fyi/pull/178) [`30b2555`](https://github.com/osbytes/crypt.fyi/commit/30b2555a6dd90ecc186727ed7205991eee38b503) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Fix `cfyi encrypt --password`: the password was ignored, so links printed as password-protected could be read with the URL alone. Secrets created with `--password` by earlier versions were not password-protected. Also add `--no-burn`, and make `--reads` turn off the default burn-after-reading instead of failing with a 400.

- Updated dependencies [[`34c254e`](https://github.com/osbytes/crypt.fyi/commit/34c254e31ba6ae874f3d4cb694154d1b64ee1bd1)]:
  - @crypt.fyi/core@0.3.0

## 0.2.2

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [[`a42dd0f`](https://github.com/osbytes/crypt.fyi/commit/a42dd0f611aaa978dc45fe7a730e4388c17ed80c)]:
  - @crypt.fyi/core@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [[`4d0c330`](https://github.com/osbytes/crypt.fyi/commit/4d0c330fa4248eb9658ff27ae10f9351f3f976bf)]:
  - @crypt.fyi/core@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`60fd59f`](https://github.com/osbytes/crypt.fyi/commit/60fd59f2af031e2c7bfee01ce097141cd598ee3c)]:
  - @crypt.fyi/core@0.1.1

## 0.1.0

### Patch Changes

- [#161](https://github.com/osbytes/crypt.fyi/pull/161) [`012b06a`](https://github.com/osbytes/crypt.fyi/commit/012b06a73dfb48f6fee5490ab5cd94446cf11892) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Update dependencies to resolve security advisories, including requiring zod 4.6.6 or later (GHSA-mrhx-c7xc-m3w5) and patched seroval and glob versions.

- Updated dependencies [[`58cc940`](https://github.com/osbytes/crypt.fyi/commit/58cc940afd424e98ce0ca6da2709333bc7b74ce4), [`c6a41a4`](https://github.com/osbytes/crypt.fyi/commit/c6a41a4600fc8596cba2cf69913275ca83f9fd5c), [`012b06a`](https://github.com/osbytes/crypt.fyi/commit/012b06a73dfb48f6fee5490ab5cd94446cf11892), [`9c5dee0`](https://github.com/osbytes/crypt.fyi/commit/9c5dee0e8fff3f907aa6aa4ec9a1d597a4c0632c)]:
  - @crypt.fyi/core@0.1.0

## 0.0.21

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.0.21

## 0.0.20

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.0.20

## 0.0.19

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.0.19

## 0.0.18

### Patch Changes

- Updated dependencies []:
  - @crypt.fyi/core@0.0.18

## 0.0.17

### Patch Changes

- [`f164f7f`](https://github.com/osbytes/crypt.fyi/commit/f164f7fe2e25872882d15ecf55a6fe330501b70e) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Test the release pipeline: npm publish for core/cli and Chrome Web Store publish for the extension.

- Updated dependencies [[`f164f7f`](https://github.com/osbytes/crypt.fyi/commit/f164f7fe2e25872882d15ecf55a6fe330501b70e)]:
  - @crypt.fyi/core@0.0.17

## 0.0.16

### Patch Changes

- [#136](https://github.com/osbytes/crypt.fyi/pull/136) [`56d841a`](https://github.com/osbytes/crypt.fyi/commit/56d841a204bd1ecb0f0615951a2d279e93546ccb) Thanks [@dillonstreator](https://github.com/dillonstreator)! - Migrate the monorepo to pnpm with supply-chain install controls, add Changesets versioning, and automate npm + Chrome Web Store releases.

- Updated dependencies [[`56d841a`](https://github.com/osbytes/crypt.fyi/commit/56d841a204bd1ecb0f0615951a2d279e93546ccb)]:
  - @crypt.fyi/core@0.0.16
