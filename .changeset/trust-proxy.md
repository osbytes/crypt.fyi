---
'@crypt.fyi/server': minor
---

Stop trusting `X-Forwarded-For` from every client. The server now uses the connection's address for IP restrictions and rate limiting unless the new `TRUST_PROXY` setting lists the reverse proxies allowed to forward the client IP. Deployments behind a proxy, load balancer or CDN must set `TRUST_PROXY`, or all requests will share the proxy's address.
