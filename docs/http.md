# HTTP and APIs

HTTP is a request-response protocol. A request has a method, a target, headers, and an optional body.

## Semantics

### Methods and idempotency

GET, HEAD, PUT, and DELETE are idempotent: repeating the request has the same intended effect as sending it once. POST and PATCH are not guaranteed to be. GET and HEAD are also safe, meaning they should not change state.

### Idempotency keys

To make a POST safe to retry, the client sends a unique key with the request. The server stores the key with the result and returns the stored result for repeats, so a retried payment is not charged twice.

### Status codes

401 means the request lacks valid authentication. 403 means the server understood but refuses access. 409 signals a conflict with current state. 429 means too many requests. 502 is a bad response from an upstream server, 503 means temporarily unavailable, and 504 is an upstream timeout.

## Caching

### Cache-Control

Cache-Control tells caches how to store responses. max-age sets how long a response stays fresh. no-cache allows storing but requires revalidation before reuse. no-store forbids storing at all.

### ETags

An ETag identifies a version of a resource. The client sends it back in If-None-Match, and the server replies 304 Not Modified without a body if nothing changed. If-Match can prevent lost updates.

## Connections

### Keep-alive

HTTP/1.1 reuses a TCP connection for several requests by default, avoiding repeated handshakes.

### HTTP/2 and HTTP/3

HTTP/2 multiplexes many streams over one TCP connection, but a lost packet stalls all of them. HTTP/3 runs over QUIC on UDP, where streams are delivered independently.

### Server-sent events

Server-sent events stream text from server to client over a single long-lived response with the content type text/event-stream. The browser reconnects automatically. WebSockets are the alternative when both sides need to send messages.

## Reliability and security

### Timeouts and retries

Every outbound call needs a timeout. Retry only failures that are likely temporary, with exponential backoff and random jitter so that clients do not retry in lockstep.

### Rate limiting

A token bucket allows short bursts while limiting the average rate. A server that rejects a request can send Retry-After to say how long to wait.

### Pagination

Offset pagination is simple but gets slower on deep pages and can skip or repeat items when data changes. Cursor pagination continues from the last item seen and stays stable.

### CORS

Browsers block scripts from reading cross-origin responses unless the server allows the origin with Access-Control-Allow-Origin. Some requests first send an OPTIONS preflight. CORS does not protect a server from non-browser clients.

### Cookies and tokens

HttpOnly hides a cookie from JavaScript, Secure limits it to HTTPS, and SameSite reduces cross-site request forgery. A signed JWT can be verified without a database lookup but is hard to revoke before it expires.
