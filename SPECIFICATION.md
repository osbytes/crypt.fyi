RFC XXXX                    crypt.fyi Protocol                January 2025


                    crypt.fyi System Specification

Status of This Memo

   This document specifies the crypt.fyi protocol for secure, ephemeral
   secret sharing. It describes the architecture, security model, and
   implementation requirements for a zero-knowledge secret sharing
   platform using post-quantum cryptography.

Copyright Notice

   Copyright (c) 2025 crypt.fyi contributors. All rights reserved.

Abstract

   This document defines the crypt.fyi protocol, a system for secure,
   ephemeral sharing of sensitive information using post-quantum
   cryptography. The protocol implements a zero-knowledge architecture
   where encrypted secrets are stored temporarily on a server that
   cannot decrypt the content. The system supports features including
   burn-after-reading, time-based expiration, IP restrictions, read
   count limits, and webhook notifications.

## Table of Contents

- [1. Introduction](#1-introduction)
- [2. Protocol Overview](#2-protocol-overview)
- [3. Cryptographic Specifications](#3-cryptographic-specifications)
- [4. Message Formats](#4-message-formats)
- [5. API Endpoints](#5-api-endpoints)
- [6. Security Considerations](#6-security-considerations)
- [7. Implementation Requirements](#7-implementation-requirements)
- [8. Error Handling](#8-error-handling)
- [9. IANA Considerations](#9-iana-considerations)
- [10. References](#10-references)

## 1. Introduction

### 1.1. Purpose

   crypt.fyi is a zero-knowledge, end-to-end encrypted secret sharing
   platform that enables users to securely share sensitive information
   using ML-KEM post-quantum encryption. The system is designed with a
   "zero-knowledge" architecture, meaning the server never has access
   to unencrypted data or encryption keys.

### 1.2. Scope

   This document outlines the system architecture, security measures,
   and interaction patterns between client and server components of the
   crypt.fyi system.

## 2. Protocol Overview

### 2.1. Architecture Components

   crypt.fyi follows a client-server architecture with the following
   main components:

   o  Web Client (Browser-based interface)
   o  Web Server (Static file server)
   o  API Server
   o  Data Store (currently Redis, holding entries until they are deleted)

### 2.2. Component Interaction Flow

```
[Web Client] <--> [Web Server] // Serves static files only
[Web Client] <--> [API Server] <--> [Redis Data Store]
     ^
     |
[Client-side Encryption/Decryption]
```

### 2.3. Zero-Knowledge Proof Mechanism

   The protocol implements a zero-knowledge proof system where the server
   can verify that a client possesses the correct decryption key without
   ever seeing the key itself:

   1. Client generates a random encryption key during secret creation
   2. Client optionally combines key with user-provided password
   3. Client computes SHA-512 hash of (key + password)
   4. Server stores encrypted content alongside the hash
   5. During retrieval, client proves knowledge by providing the same hash
   6. Server releases encrypted content only upon hash verification
   7. Client performs decryption locally using the original key/password

### 2.4. URL and Out-of-Band Key Security

   After creating a secret, the client MUST present all of the following:

   - A combined URL with the decryption key in the URL fragment
   - A key-free URL
   - The decryption key as a separate value

   The combined URL supports one-step sharing while keeping the key in a
   browser-only fragment. The key-free URL allows the sender to deliver the
   URL and key through separate channels. QR codes currently encode the
   combined URL.

   When a key-free URL is opened, the client MUST prompt for the decryption
   key and MUST keep that key client-side. A `key` query parameter MUST NOT be
   accepted as a decryption key. If one is present, the client MUST remove it
   from the current browser-history entry before application initialization
   and warn that the unsafe value may already have reached server logs.

   URL fragments are processed entirely client-side by the browser and are
   never sent in HTTP requests. This preserves the zero-knowledge architecture
   for combined URLs while the key-free form supports out-of-band delivery.

### 2.5. Server Separation

   The system deliberately separates the web server (serving static
   files) from the API server for enhanced security:

#### 2.5.1. Web Server

   - MUST serve only static files (HTML, CSS, JS)
   - MUST be configured not to log URL query strings, because outdated or
     unsafe links may contain sensitive values
   - MUST be configured with strict Content Security Policy (CSP)
   - SHOULD run on a separate server/hosting platform from API server

#### 2.5.2. API Server

   - MUST handle only encrypted data operations
   - MUST NOT receive or process URLs containing decryption keys
   - MUST only receive hashed keys for verification (see Section 3.2)
   - MUST operate independently from web server

   This separation ensures that even if the web server logs are
   compromised, the decryption keys remain secure as they are never
   transmitted to any server component.

## 3. Cryptographic Specifications

### 3.1. Encryption Algorithms

   The system supports multiple encryption algorithms identified by
   algorithm identifiers:

   - `"aes-256-gcm"`: AES-256 in Galois/Counter Mode
   - `"ml-kem-768"`: ML-KEM-768 post-quantum algorithm (legacy)
   - `"ml-kem-768-2"`: ML-KEM-768 with ChaCha20-Poly1305 (current)

#### 3.1.1. ML-KEM-768-2 (Recommended)

   Implementations using ML-KEM-768-2 MUST use:
   - ML-KEM-768 for key encapsulation
   - SHA3-512 for key derivation from password and salt
   - ChaCha20-Poly1305 for symmetric encryption
   - 32-byte random salt
   - 12-byte random initialization vector

#### 3.1.2. Key Derivation

   Key derivation process for ML-KEM-768-2:
   1. Generate 32-byte random salt
   2. Derive key using SHA3-512(password || salt)
   3. Generate ML-KEM-768 keypair using derived key
   4. Perform key encapsulation to get shared secret
   5. Use shared secret with ChaCha20-Poly1305

### 3.2. Hash Functions

   Implementations MUST use:
   - SHA-512 for key verification hash without a password (key only), and
     for legacy links
   - Argon2id for key verification hash with a password (key + password)
   - SHA3-512 for key derivation in ML-KEM-768-2

### 3.3. Compression

   Implementations MAY use optional compression:
   - `"zlib:pako"`: zlib compression via pako library
   - `"none"`: no compression (default)

## 4. Message Formats

### 4.1. Vault Entry Structure

```json
{
  "c": "<base64-encoded-encrypted-content>",
  "h": "<verification-hash-of-key-and-password>",
  "m": {
    "compression": {
      "algorithm": "zlib:pako" | "none"
    },
    "encryption": {
      "algorithm": "aes-256-gcm" | "ml-kem-768" | "ml-kem-768-2"
    }
  },
  "b": <boolean-burn-after-reading>,
  "dt": "<delete-token>",
  "ttl": <time-to-live-milliseconds>,
  "cd": <created-date-timestamp>,
  "ips": "<encrypted-ip-cidr-allowlist>",
  "rc": <read-count-limit>,
  "fc": <failed-attempts-limit>,
  "wh": {
    "u": "<encrypted-webhook-url>",
    "n": "<webhook-name>",
    "r": <notify-on-read>,
    "fpk": <notify-on-failed-key>,
    "fip": <notify-on-failed-ip>,
    "b": <notify-on-burn>
  }
}
```

## 5. API Endpoints

   Complete API specification available at: [https://api.crypt.fyi/docs](https://api.crypt.fyi/docs)

### 5.1. Create Vault Entry

   ```http
   POST /vault
   ```
   
   Creates a new vault entry with encrypted content.

### 5.2. Retrieve Vault Entry

   ```http
   GET /vault/{vaultId}?h={hash}
   ```
   
   Retrieves vault content using vault ID and key hash.

### 5.3. Check Vault Existence

   ```http
   HEAD /vault/{vaultId}
   ```
   
   Checks if a vault entry exists without retrieving content.

### 5.4. Delete Vault Entry

   ```http
   DELETE /vault/{vaultId}
   ```
   
   Deletes vault entry using delete token.

## 6. Security Considerations

### 6.1. Zero-Knowledge Architecture

   The system implements true zero-knowledge security where the server
   can verify client authorization without learning any sensitive
   information:

   - Server MUST only receive and store encrypted data
   - Server MUST NOT be able to decrypt content under any circumstances
   - No user accounts or authentication MUST be required
   - Server MUST NOT log sensitive data or encryption keys
   - Decryption keys MUST NOT be transmitted to the server; combined links use
     URL fragments and key-free links use out-of-band delivery
   - Client MUST prove key possession through cryptographic hash
     verification
   - Hash MUST NOT be reversible to obtain the original key or password
   - Even with full API server compromise, encrypted data MUST remain
     secure

   These guarantees cover the API server and its data store. They do not
   cover whoever delivers the client code: a browser client runs whatever
   JavaScript its web host serves, so a compromised web host, deploy
   pipeline or web image can read plaintext and keys in the browser.
   Clients that do not load code at run time (the CLI and desktop app)
   are not exposed to this.

### 6.2. Data Security

   - Data MUST have automatic expiration (TTL: 1 second to 7 days)
   - Burn after reading MUST use atomic data store operations
   - Read count limits MUST NOT exceed 10 reads
   - Failed attempt limits MUST be between 1-10 attempts before burning
   - Implementations MAY persist data to disk or keep it in memory only. A
     memory-only data store loses all unexpired entries when it restarts
   - Persisted data MUST NOT include plaintext secrets, encryption keys, or
     passwords
   - An entry is deleted when it expires, is burned, exhausts its failed
     attempts, or is removed with its delete token. Deletion carries two
     separate guarantees:
     - Deleted entries MUST NOT be released. Deciding to release an entry
       and deleting it MUST be a single atomic operation, so that concurrent
       requests cannot race, and once an entry is deleted the server MUST NOT
       release it through the API. This MUST also hold after a data store
       restart or crash: an acknowledged deletion MUST be durable, and
       recovery MUST NOT restore a deleted entry. Backups of persisted data
       SHOULD NOT be taken, because restoring one can bring back deleted
       entries
     - Deleted entries MUST be purged. The data store MUST release any
       snapshot, memory, or other reference to a deleted entry as soon as is
       possible at scale. Data that remains on disk but cannot be released
       through the API is acceptable until the data store is able to purge
       it, which SHOULD happen as soon as it can. Implementations SHOULD
       encrypt the underlying disk, because purging does not guarantee that
       the physical blocks are erased
   - The verification hash MUST NOT be stored in plaintext; servers MUST store
     a keyed digest (HMAC-SHA-256) bound to the vault ID, so a datastore dump
     alone cannot be replayed to read or burn an entry
   - Delete tokens MUST NOT be stored in plaintext; servers MUST store them
     encrypted so they can be returned in webhook payloads
   - The server-side key that protects these values MUST be rotatable without
     making unexpired entries unreadable. Servers SHOULD hold a keyring of one
     primary key, used for all new writes, and previous keys used only for
     reads, and SHOULD tag each stored ciphertext and digest with the id of
     the key that produced it. The reference implementation uses
     `m2:<kid>:` ciphertexts (AES-256-GCM with an HKDF-derived key, the header
     bound as associated data) and `hm2:<kid>:` HMAC-SHA-256 digests, where
     `kid` is derived from the key itself. Encrypted values SHOULD be
     re-encrypted with the primary key after a rotation. Digests cannot be
     re-keyed without the original hash, so a previous key MUST stay loaded
     until every entry digested with it has expired, which the maximum TTL
     bounds
   - A read MUST fail without consuming a failed attempt when the entry's key
     is not loaded, so a misconfigured keyring cannot burn entries

### 6.3. Access Control

   - IP address restrictions MAY use CIDR notation
   - Implementations MUST NOT allow more than 3 IP restrictions per
     vault entry
   - Key authentication MUST use the verification hash defined in
     Section 3.2

### 6.4. Transport Security

   - All API endpoints MUST use HTTPS
   - CORS protection MUST be implemented with configurable origins
   - Rate limiting MUST be enforced (default: 10 requests per minute
     per IP)
   - Request size limits MUST be enforced (default: 100KB)
   - Strict Content Security Policy (CSP) MUST be implemented:
     - `eval()` and `unsafe-inline` MUST NOT be allowed
     - Source origins MUST be restricted
     - Frame ancestors MUST be disabled
     - MIME type checking MUST be strict
   - Security headers MUST be implemented (HSTS, XSS protection, etc.)

### 6.5. Webhook Security

   - Webhook URLs MUST be encrypted in storage
   - Retry attempts MUST be configurable with a maximum of 5
   - Request timeout protection MUST be implemented (3 seconds default)
   - Implementations MAY send event notifications for:
     - Successful reads
     - Failed authentication attempts
     - IP access violations
     - Secret burning

## 7. Implementation Requirements

### 7.1. Storage Requirements

#### 7.1.1. Data Store Configuration

   - Implementations MUST meet the requirements in Section 6.2 through a data
     store adapter. Redis is the current adapter; others, such as PostgreSQL
     or SQLite, MAY be added if they meet the same requirements
   - The Redis adapter, when persisting data, MUST use `appendonly yes` and
     `appendfsync always` so that a deletion is on disk before it is
     acknowledged. RDB save points MUST be disabled, because restoring an
     older snapshot can bring back a deleted entry. Deleted data is purged
     when Redis rewrites the append-only file
   - TTL per entry MUST be configurable (1 second to 7 days)
   - Automatic expiration and cleanup MUST be implemented
   - Atomic operations MUST be used for critical functions:
     - Burn-after-reading implementation
     - Read count decrementation
     - Failed attempt tracking

#### 7.1.2. Concurrency Requirements

   - Implementations MUST support concurrent access
   - Data consistency MUST be maintained using atomic transactions
   - Atomic operations SHOULD use the data store's native mechanism to prevent
     race conditions (Lua scripts in Redis)
   - Concurrent read/delete operations MUST meet the guarantees in Section 6.2

#### 7.1.3. Performance Requirements

   - Read and write operations SHOULD be optimized for speed
   - Concurrent requests MUST be handled efficiently
   - Storage deployment SHOULD be scalable
   - Connection pooling SHOULD be used for optimal performance

### 7.2. Server Configuration

#### 7.2.1. Environment Variables

   Key configuration parameters:
   - `REDIS_URL`: Redis connection string
   - `ENCRYPTION_KEY`: Server-side encryption key for metadata (primary key)
   - `ENCRYPTION_PREVIOUS_KEYS`: Comma-separated previous keys, accepted for
     reads only while rotating `ENCRYPTION_KEY`
   - `RATE_LIMIT_MAX`: Maximum requests per time window
   - `TRUST_PROXY`: Comma-separated addresses or CIDR blocks of reverse
     proxies whose `X-Forwarded-For` is trusted. The client IP drives IP
     restrictions and rate limiting, so servers MUST NOT trust forwarded
     headers from any other peer; the default trusts none
   - `BODY_LIMIT_BYTES`: Maximum request body size
   - `CORS_ORIGIN`: Allowed CORS origins
   - `WEBHOOK_*`: Webhook configuration parameters

#### 7.2.2. Default Limits

   - Vault entry TTL SHOULD default to 1 hour (MUST be configurable:
     1s to 7 days)
   - Body limit SHOULD default to 100KB
   - Rate limit SHOULD default to 10 requests per minute per IP
   - IP restrictions MUST NOT exceed 3 per vault
   - Read count MUST NOT exceed 10
   - Vault ID length SHOULD be 20 characters
   - Delete token length SHOULD be 20 characters

## 8. Error Handling

### 8.1. HTTP Status Codes

   - `200`: Success
   - `201`: Vault entry created successfully  
   - `400`: Invalid key/password hash or malformed request
   - `404`: Vault entry not found or already burned
   - `429`: Rate limit exceeded
   - `500`: Internal server error

### 8.2. Error Response Format

   Error responses include appropriate error messages in the response
   body following standard HTTP error response patterns.

## 9. IANA Considerations

   This document does not require any IANA actions. The protocol uses
   standard HTTP methods and does not define new URI schemes, media
   types, or other values requiring IANA registration.

## 10. References

### 10.1. Normative References

   - **[RFC2119]** Bradner, S., "Key words for use in RFCs to Indicate
     Requirement Levels", BCP 14, RFC 2119, March 1997.

   - **[RFC8446]** Rescorla, E., "The Transport Layer Security (TLS)
     Protocol Version 1.3", RFC 8446, August 2018.

### 10.2. Informative References

   - **[ML-KEM]** National Institute of Standards and Technology,
     "Module-Lattice-based Key-Encapsulation Mechanism
     Standard", FIPS 203, August 2024.

   - **[ChaCha20]** Nir, Y. and A. Langley, "ChaCha20 and Poly1305 for IETF
     Protocols", RFC 8439, June 2018.

## Authors' Addresses

   **crypt.fyi contributors**
   - Email: [hi@crypt.fyi](mailto:hi@crypt.fyi)
   - URI: [https://crypt.fyi](https://crypt.fyi)
