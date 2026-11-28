---
'@crypt.fyi/core': patch
'@crypt.fyi/web': patch
---

Explain why creating a secret failed when it is too large for the server or the request was rate limited, instead of showing "unexpected status code 413/429". After creating a secret, and on each recipient screen, focus moves to the new heading. Links whose `?p=true` was stripped still ask for the password, and shared files only download from data embedded in the secret. Core adds the matching translations.
