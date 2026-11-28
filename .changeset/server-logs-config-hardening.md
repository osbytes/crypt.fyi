---
'@crypt.fyi/server': patch
---

Boolean settings (`OTEL_ENABLED`, `WEBHOOK_REMOVE_ON_COMPLETE`, `WEBHOOK_REMOVE_ON_FAIL`, `WEBHOOK_REQUIRE_HTTPS`) now read `false` and `0` as false and reject unrecognised values; before, any non-empty value meant true. Request logs record the route pattern instead of the vault ID and no longer include client IP addresses or ports, and OpenTelemetry spans no longer record the verification hash. If the rate-limit store fails, requests are served instead of returning 500, and 5xx responses no longer include internal error messages.
