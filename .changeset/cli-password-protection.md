---
'@crypt.fyi/cli': patch
---

Fix `cfyi encrypt --password`: the password was ignored, so links printed as password-protected could be read with the URL alone. Secrets created with `--password` by earlier versions were not password-protected. Also add `--no-burn`, and make `--reads` turn off the default burn-after-reading instead of failing with a 400.
