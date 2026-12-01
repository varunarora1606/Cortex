# Redis

Redis is an open source, in-memory data structure store. It is used as a database, a cache, a message broker, and a streaming engine. Because data lives in RAM, reads and writes typically complete in well under a millisecond. Redis was created by Salvatore Sanfilippo in 2009 and is written in C.

Unlike a plain key-value cache, Redis values are rich data structures: strings, lists, sets, sorted sets, hashes, streams, bitmaps, HyperLogLogs, and geospatial indexes. Each type comes with its own atomic commands, so the server does work that would otherwise need a read-modify-write cycle in the client.

## Architecture

### Single-threaded command execution

Redis executes commands on a single main thread. Because only one command runs at a time, every command is atomic and there are no locks around the data. This is a big part of why Redis is simple to reason about. Since Redis 6, optional I/O threads can handle reading from and writing to sockets, but command execution itself is still single-threaded.

The consequence is that a slow command blocks every other client. Commands like KEYS on a large database, or SMEMBERS on a huge set, can stall the server. Prefer SCAN, SSCAN, HSCAN, and ZSCAN, which iterate in small steps.

### Event loop

Redis uses an event loop built on epoll (Linux), kqueue (BSD and macOS), or select as a fallback. The loop waits for sockets to become readable, parses a command, executes it, and queues the reply. This lets one thread serve tens of thousands of connections.

### The RESP protocol

Clients talk to Redis using RESP, the Redis Serialization Protocol. It is a simple text-prefixed binary-safe protocol. The first byte of each message tells you its type:

- `+` simple string, for example `+OK`
- `-` error, for example `-ERR unknown command`
- `:` integer, for example `:1000`
- `$` bulk string, prefixed with its byte length, for example `$5\r\nhello\r\n`
- `*` array, prefixed with the element count

A command such as `SET name varun` is sent as an array of three bulk strings. Lines end with CRLF (`\r\n`). Redis 6 introduced RESP3, which adds richer types such as maps, sets, doubles, and booleans, and is enabled per connection with the HELLO command.

## Data types

### Strings

Strings are the most basic type. They are binary-safe and can hold text, serialized objects, or raw bytes up to 512 MB. Common commands are SET, GET, MSET, MGET, INCR, DECR, INCRBY, APPEND, and GETRANGE. INCR is atomic, which makes strings good for counters and rate limiters. `SET key value NX EX 30` sets a key only if it does not exist and gives it a 30 second TTL, which is the standard building block for a simple lock.

### Lists

A list is a sequence of strings ordered by insertion, implemented as a quicklist (a linked list of compact nodes). LPUSH and RPUSH add to either end, LPOP and RPOP remove from either end, and LRANGE reads a slice. BLPOP and BRPOP block until an element is available, which makes lists a simple work queue. Access by index in the middle of a long list is O(N), so do not use lists for random access.

### Hashes

A hash maps field names to values inside one key, like a small object. HSET, HGET, HMGET, HGETALL, HINCRBY, and HDEL are the main commands. Small hashes are stored in a compact encoding that uses far less memory than the same number of separate string keys, so modelling objects as hashes is memory efficient.

### Sets

A set is an unordered collection of unique strings. SADD, SREM, SISMEMBER, SMEMBERS, and SCARD are the basics. SINTER, SUNION, and SDIFF compute intersections, unions, and differences on the server. Sets suit tags, unique visitors, and membership checks.

### Sorted sets

A sorted set (ZSET) stores unique members, each with a floating-point score, kept ordered by score. ZADD, ZRANGE, ZREVRANGE, ZRANGEBYSCORE, ZRANK, and ZINCRBY are the main commands. Internally a sorted set uses a skip list plus a hash table, giving O(log N) inserts and lookups. Leaderboards, priority queues, and time-ordered indexes are classic uses.

### Streams

A stream is an append-only log of entries, each with an ID like `1700000000000-0` and a set of field-value pairs. XADD appends an entry, XRANGE reads a range, and XREAD reads new entries, optionally blocking. Consumer groups (XGROUP, XREADGROUP, XACK) let several consumers share a stream, with each entry delivered to one consumer in the group and tracked until acknowledged. Streams are Redis's answer to Kafka-style workloads at smaller scale.

### Bitmaps, HyperLogLog, and geospatial

Bitmaps are strings treated as bit arrays, using SETBIT, GETBIT, and BITCOUNT. They are very compact for flags such as daily active users. HyperLogLog (PFADD, PFCOUNT) estimates the number of unique elements using at most about 12 KB with a standard error of roughly 0.81 percent. Geospatial commands (GEOADD, GEOSEARCH) store coordinates in a sorted set and find points within a radius or box.

## Keys, expiry, and eviction

### Key expiration

Any key can have a time to live set with EXPIRE, PEXPIRE, or the EX and PX options of SET. TTL and PTTL report the remaining time. Redis removes expired keys in two ways. Passive expiration happens when a client accesses a key and Redis finds it expired. Active expiration runs periodically, sampling keys that have a TTL and deleting the expired ones. Because of this, an expired key can briefly still use memory.

### Eviction policies

When Redis reaches the limit set by `maxmemory`, the `maxmemory-policy` setting decides what happens:

- `noeviction`: reject writes that would use more memory (the default)
- `allkeys-lru`: evict the least recently used keys from all keys
- `volatile-lru`: evict least recently used keys among those with a TTL
- `allkeys-lfu`: evict the least frequently used keys from all keys
- `volatile-lfu`: evict least frequently used keys among those with a TTL
- `allkeys-random` and `volatile-random`: evict random keys
- `volatile-ttl`: evict keys with the nearest expiry

Redis uses approximated LRU and LFU, sampling a few keys rather than tracking exact ordering, which saves memory. For a pure cache, `allkeys-lru` or `allkeys-lfu` is the usual choice.

## Persistence

Redis keeps data in memory, but it can write it to disk so it survives restarts. There are two mechanisms, and they can be combined.

### RDB snapshots

RDB creates point-in-time snapshots of the whole dataset in a compact binary file, usually `dump.rdb`. A snapshot is triggered by the `save` configuration rules (for example, save after 60 seconds if at least 10000 keys changed), by the SAVE command (blocking), or by BGSAVE, which forks a child process to write the file while the parent keeps serving clients. Fork uses copy-on-write memory, so a heavily written dataset can use extra RAM during a snapshot.

RDB files are small, fast to load, and good for backups and disaster recovery. The weakness is durability: any writes since the last snapshot are lost on a crash.

### AOF (append-only file)

AOF logs every write operation the server receives. On restart, Redis replays the log to rebuild the dataset. The `appendfsync` setting controls how often the log is flushed to disk:

- `always`: fsync after every write. Safest, slowest.
- `everysec`: fsync once per second. The default and a good balance; at most about one second of writes can be lost.
- `no`: let the operating system decide. Fastest, least safe.

The AOF grows over time, so Redis rewrites it in the background with BGREWRITEAOF, producing the smallest sequence of commands that recreates the current data. Since Redis 7, the AOF is split into a base file plus incremental files tracked by a manifest, which makes rewrites cheaper.

### RDB versus AOF

RDB is compact and quick to restore but can lose minutes of data. AOF is more durable and its log is human-readable, but files are larger and restarts are slower. Many production setups enable both: RDB for backups and fast restarts, AOF for durability. When both are enabled at startup, Redis loads the AOF because it is the more complete record. Turning both off gives a pure cache with no persistence.

## Replication

### How primary-replica replication works

Redis uses asynchronous primary-replica replication. A replica connects to a primary with REPLICAOF (formerly SLAVEOF). The primary handles all writes and streams the command stream to its replicas. Replicas are read-only by default, so reads can be spread across them.

When a replica first connects, it performs a full resynchronization: the primary runs BGSAVE to create an RDB file, sends it to the replica, and buffers writes that happen meanwhile, then sends those buffered commands. After that, the replica stays in sync by receiving the live command stream.

### Partial resynchronization

If a replica disconnects briefly, a full resync is not required. The primary keeps a replication backlog, a ring buffer of recent writes. Each primary has a replication ID and a replication offset. On reconnect the replica sends PSYNC with the ID and the offset it has reached. If that offset is still in the backlog, the primary sends only the missing commands.

### Consistency caveats

Because replication is asynchronous, the primary can acknowledge a write and then fail before the replica receives it, losing that write after failover. The WAIT command blocks until a given number of replicas have acknowledged writes, which reduces but does not eliminate this risk. Replicas can also return stale reads.

## High availability and scaling

### Redis Sentinel

Sentinel is a separate process group that monitors primaries and replicas. If a quorum of Sentinels agrees the primary is unreachable, they elect a leader Sentinel, promote one replica to primary, reconfigure the other replicas, and tell clients the new address. Run at least three Sentinels on separate machines so that a majority can still decide when one fails.

### Redis Cluster

Redis Cluster shards data across multiple primaries. The key space is divided into 16384 hash slots. A key's slot is `CRC16(key) mod 16384`, and each primary owns a range of slots. Each primary can have replicas for failover. Clients that ask the wrong node receive a MOVED redirect and learn the correct node.

Multi-key commands only work when all keys are in the same slot. You can force this with hash tags: only the part of the key inside curly braces is hashed, so `{user:42}:profile` and `{user:42}:cart` land in the same slot.

## Transactions, scripting, and messaging

### Transactions

MULTI starts a transaction, subsequent commands are queued, and EXEC runs them in one uninterrupted block. DISCARD cancels. Redis transactions do not roll back: if one command fails at runtime, the others still run. WATCH implements optimistic locking: if a watched key changes before EXEC, the transaction is aborted and the client can retry.

### Lua scripting and functions

EVAL runs a Lua script atomically on the server, which is useful for multi-step logic like a safe lock release or a rate limiter. Scripts block the server while running, so keep them short. Redis 7 added Functions, which are named, persisted libraries of server-side code managed with FUNCTION LOAD and called with FCALL.

### Pub/Sub

Publishers send messages to channels with PUBLISH and subscribers receive them after SUBSCRIBE or PSUBSCRIBE for patterns. Pub/Sub is fire-and-forget: a subscriber that is offline when a message is published never sees it, and nothing is stored. If you need durability or replay, use Streams.

### Pipelining

Pipelining sends many commands without waiting for each reply, then reads all replies together. It removes network round-trip latency from the equation and can improve throughput by an order of magnitude for bulk operations. Unlike a transaction, a pipeline is not atomic.

## Operations and security

### Monitoring and memory

INFO reports server, memory, persistence, and replication statistics. `INFO memory` shows used memory and fragmentation ratio. SLOWLOG records commands slower than a configured threshold. MONITOR streams every command in real time but is costly, so avoid it on busy production servers. MEMORY USAGE key estimates a key's memory cost.

### Security

Redis should never be exposed directly to the internet. Bind it to private interfaces, enable `protected-mode`, and use firewalls. Since Redis 6, ACLs let you create users with specific command and key permissions, replacing the single shared password of `requirepass`. TLS can encrypt client and replication traffic. Rename or disable dangerous commands such as FLUSHALL and CONFIG for application users through ACL rules.

### Common use cases

- **Caching:** store computed results with a TTL and an eviction policy.
- **Session storage:** keep user sessions in hashes or strings with expiry.
- **Rate limiting:** use INCR with EXPIRE, or a sliding window with sorted sets.
- **Leaderboards:** sorted sets keyed by score.
- **Queues:** lists with BLPOP, or streams with consumer groups.
- **Distributed locks:** `SET key token NX PX ttl`, released with a Lua script that checks the token.
- **Real-time analytics:** bitmaps and HyperLogLog for counting.
