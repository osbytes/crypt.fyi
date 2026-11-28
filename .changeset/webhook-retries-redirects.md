---
'@crypt.fyi/server': patch
---

Webhook deliveries are now retried with the configured `WEBHOOK_MAX_ATTEMPTS` and backoff when the receiver fails or times out; previously a failed delivery was dropped after about 3 seconds. Deliveries no longer follow redirects, and the webhook URL is checked again against private and reserved addresses before each delivery.
