export type Case = { q: string; source: string; headings: string[] };

// Held-out cases: run only for final numbers, never tune against them.
export const holdout: Case[] = [
  {
    q: "How can several workers take jobs from one table without grabbing the same row?",
    source: "postgres.md",
    headings: ["Row locks"],
  },
  {
    q: "How is committed data recovered after a crash in Postgres?",
    source: "postgres.md",
    headings: ["Write-ahead log"],
  },
  {
    q: "Which index should I use for searching inside jsonb?",
    source: "postgres.md",
    headings: ["GIN indexes"],
  },
  {
    q: "Why is opening thousands of database connections a problem?",
    source: "postgres.md",
    headings: ["Connection pooling"],
  },
  {
    q: "What is a fast way to remove last year's data from a huge table?",
    source: "postgres.md",
    headings: ["Partitioning"],
  },
  {
    q: "Two transactions are stuck waiting on each other, what does Postgres do?",
    source: "postgres.md",
    headings: ["Deadlocks"],
  },
  {
    q: "How do I keep all events for one customer in order?",
    source: "kafka.md",
    headings: ["Keys and partitioning"],
  },
  {
    q: "My consumer is slow and keeps getting kicked out of the group, why?",
    source: "kafka.md",
    headings: ["Rebalancing"],
  },
  {
    q: "Which producer setting waits for every in-sync copy?",
    source: "kafka.md",
    headings: ["Acknowledgements"],
  },
  {
    q: "What stops producer retries from creating duplicates?",
    source: "kafka.md",
    headings: ["Idempotence and transactions"],
  },
  {
    q: "Does Kafka still need ZooKeeper?",
    source: "kafka.md",
    headings: ["KRaft"],
  },
  {
    q: "Is ordering guaranteed across a whole topic?",
    source: "kafka.md",
    headings: ["Topics and partitions"],
  },
  {
    q: "How do I make my final image smaller?",
    source: "docker.md",
    headings: ["Multi-stage builds"],
  },
  {
    q: "Why can't my app connect to the database using localhost?",
    source: "docker.md",
    headings: ["Networking"],
  },
  {
    q: "My app starts before the database is ready, how do I fix that?",
    source: "docker.md",
    headings: ["Health checks and startup order"],
  },
  {
    q: "How is a container different from a virtual machine?",
    source: "docker.md",
    headings: ["Namespaces and cgroups"],
  },
  {
    q: "How do I stop node_modules being sent to the builder?",
    source: "docker.md",
    headings: ["Dockerignore"],
  },
  {
    q: "Does compose down delete my named volumes?",
    source: "docker.md",
    headings: ["Compose services"],
  },
  {
    q: "What is the difference between 401 and 403?",
    source: "http.md",
    headings: ["Status codes"],
  },
  {
    q: "How can the server avoid resending a file the browser already has?",
    source: "http.md",
    headings: ["ETags"],
  },
  {
    q: "How do I stream tokens from my server to the browser?",
    source: "http.md",
    headings: ["Server-sent events"],
  },
  {
    q: "Why do deep pages get slow and show repeated items?",
    source: "http.md",
    headings: ["Pagination"],
  },
  {
    q: "What is the downside of JWTs when a user logs out?",
    source: "http.md",
    headings: ["Cookies and tokens"],
  },
  {
    q: "Why can one lost packet stall every request in HTTP/2?",
    source: "http.md",
    headings: ["HTTP/2 and HTTP/3"],
  },
];

// Dev cases for the new docs: use these while tuning.
export const devCases: Case[] = [
  {
    q: "Why doesn't my table file get smaller after deleting lots of rows?",
    source: "postgres.md",
    headings: ["Vacuum"],
  },
  {
    q: "Why can someone read a row while another transaction is updating it?",
    source: "postgres.md",
    headings: ["MVCC"],
  },
  {
    q: "Which level can fail my transaction and force me to retry it?",
    source: "postgres.md",
    headings: ["Isolation levels"],
  },
  {
    q: "My query is slow, how do I see what the database is actually doing?",
    source: "postgres.md",
    headings: ["Reading query plans"],
  },
  {
    q: "How can I index only the rows that are still pending?",
    source: "postgres.md",
    headings: ["Partial and covering indexes"],
  },
  {
    q: "Does column order matter in a composite index?",
    source: "postgres.md",
    headings: ["B-tree indexes"],
  },
  {
    q: "Why are some of my consumers receiving nothing?",
    source: "kafka.md",
    headings: ["Consumer groups"],
  },
  {
    q: "Why did the same message get processed twice after a crash?",
    source: "kafka.md",
    headings: ["Offset commits"],
  },
  {
    q: "How do I know whether consumers are falling behind?",
    source: "kafka.md",
    headings: ["Consumer lag"],
  },
  {
    q: "How can I keep only the newest value for each key?",
    source: "kafka.md",
    headings: ["Retention and compaction"],
  },
  {
    q: "What should I do with a message that always fails?",
    source: "kafka.md",
    headings: ["Dead letter topics"],
  },
  {
    q: "How can I trade a little latency for higher throughput when sending?",
    source: "kafka.md",
    headings: ["Batching and compression"],
  },
  {
    q: "Why does every code change reinstall all my dependencies?",
    source: "docker.md",
    headings: ["Layers and build cache"],
  },
  {
    q: "My database data disappears when I recreate the container, how do I keep it?",
    source: "docker.md",
    headings: ["Volumes and bind mounts"],
  },
  {
    q: "What does exit code 137 usually mean?",
    source: "docker.md",
    headings: ["Resource limits"],
  },
  {
    q: "What happens to in-flight requests when a container is stopped?",
    source: "docker.md",
    headings: ["Stopping containers"],
  },
  {
    q: "Which instruction provides default arguments that can be overridden?",
    source: "docker.md",
    headings: ["ENTRYPOINT and CMD"],
  },
  {
    q: "Why shouldn't passwords be written into the image?",
    source: "docker.md",
    headings: ["Running as non-root"],
  },
  {
    q: "How do I stop a retried payment request from charging twice?",
    source: "http.md",
    headings: ["Idempotency keys"],
  },
  {
    q: "Which requests are safe to send more than once?",
    source: "http.md",
    headings: ["Methods and idempotency"],
  },
  {
    q: "What is the difference between no-cache and no-store?",
    source: "http.md",
    headings: ["Cache-Control"],
  },
  {
    q: "Why should retries have jitter?",
    source: "http.md",
    headings: ["Timeouts and retries"],
  },
  {
    q: "Why does the browser block my frontend from reading the API response?",
    source: "http.md",
    headings: ["CORS"],
  },
  {
    q: "How does a token bucket handle bursts?",
    source: "http.md",
    headings: ["Rate limiting"],
  },
];

export const original: Case[] = [
  // ---- redis.md ----
  {
    q: "What's the difference between RDB and AOF?",
    source: "redis.md",
    headings: ["RDB versus AOF"],
  },
  {
    q: "How does a Redis cluster decide which node holds a key?",
    source: "redis.md",
    headings: ["Redis Cluster"],
  },
  {
    q: "How do I stop losing data when the server restarts?",
    source: "redis.md",
    headings: ["Persistence", "AOF (append-only file)", "RDB versus AOF"],
  },
  {
    q: "What does appendfsync everysec do?",
    source: "redis.md",
    headings: ["AOF (append-only file)"],
  },
  {
    q: "How does a replica catch up after a brief disconnect?",
    source: "redis.md",
    headings: ["Partial resynchronization"],
  },
  {
    q: "What happens when Redis hits maxmemory?",
    source: "redis.md",
    headings: ["Eviction policies"],
  },
  { q: "What are hash tags?", source: "redis.md", headings: ["Redis Cluster"] },
  {
    q: "Why is Pub/Sub not durable?",
    source: "redis.md",
    headings: ["Pub/Sub"],
  },
  {
    q: "How do transactions work with WATCH?",
    source: "redis.md",
    headings: ["Transactions"],
  },
  {
    q: "Why does one slow command block every other client?",
    source: "redis.md",
    headings: ["Single-threaded command execution"],
  },
  {
    q: "What does the first byte of a RESP message mean?",
    source: "redis.md",
    headings: ["The RESP protocol"],
  },
  {
    q: "How can I count unique items using very little memory?",
    source: "redis.md",
    headings: ["Bitmaps, HyperLogLog, and geospatial"],
  },
  {
    q: "What does Sentinel do when the primary fails?",
    source: "redis.md",
    headings: ["Redis Sentinel"],
  },

  // ---- golang.md ----
  {
    q: "Why does my goroutine never exit?",
    source: "golang.md",
    headings: ["Common concurrency pitfalls"],
  },
  {
    q: "How do I check whether a map key exists?",
    source: "golang.md",
    headings: ["Maps"],
  },
  {
    q: "Why is my error not nil when I return a nil pointer?",
    source: "golang.md",
    headings: ["The nil interface gotcha"],
  },
  {
    q: "How do I wait for several goroutines to finish?",
    source: "golang.md",
    headings: ["The sync package"],
  },
  {
    q: "How do I cancel a long running operation?",
    source: "golang.md",
    headings: ["Context"],
  },
  {
    q: "How do I add a timeout to a channel receive?",
    source: "golang.md",
    headings: ["The select statement"],
  },
  {
    q: "How do I wrap and inspect errors?",
    source: "golang.md",
    headings: ["Error handling"],
  },
  {
    q: "What is escape analysis?",
    source: "golang.md",
    headings: ["Stack versus heap and escape analysis"],
  },
  {
    q: "What does a table-driven test look like?",
    source: "golang.md",
    headings: ["Testing"],
  },
  {
    q: "What does GOGC control?",
    source: "golang.md",
    headings: ["Garbage collection"],
  },
  {
    q: "What happens if two threads write the same variable?",
    source: "golang.md",
    headings: ["Common concurrency pitfalls"],
  },
];
