# PostgreSQL

PostgreSQL is an open source relational database. It stores data in tables, enforces constraints, and supports ACID transactions.

## Storage and concurrency

### MVCC

PostgreSQL uses multiversion concurrency control. An UPDATE does not overwrite a row in place; it writes a new row version and marks the old one as expired. Readers see the versions that were committed according to their snapshot, so readers do not block writers and writers do not block readers.

### Vacuum

Old row versions that no transaction can see are called dead tuples. VACUUM marks their space as reusable, and autovacuum runs it automatically. A plain VACUUM usually does not shrink the file on disk. VACUUM FULL rewrites the table and returns space to the operating system, but holds an exclusive lock. Long-running transactions prevent dead tuples from being cleaned and cause table bloat.

### Write-ahead log

Every change is recorded in the write-ahead log (WAL) before the data files are updated. A commit is durable once its WAL records are flushed to disk. After a crash, PostgreSQL replays the WAL from the last checkpoint. Setting synchronous_commit to off makes commits faster but can lose the most recent transactions in a crash.

## Transactions

### Isolation levels

The default level is Read Committed, where each statement sees data committed before it began. Repeatable Read takes one snapshot for the whole transaction. Serializable behaves as if transactions ran one at a time and may abort one with a serialization failure, which the application must retry.

### Row locks

SELECT ... FOR UPDATE locks the selected rows until the transaction ends, so concurrent transactions cannot change them. Adding SKIP LOCKED skips rows that are already locked, which lets several workers pull jobs from one table without waiting on each other. NOWAIT returns an error instead of waiting.

### Deadlocks

A deadlock happens when two transactions each hold a lock the other needs. PostgreSQL detects this and aborts one of them. Acquiring locks in a consistent order prevents most deadlocks.

## Indexes

### B-tree indexes

B-tree is the default index type and handles equality, ranges, and sorting. In a multicolumn index, column order matters: the index is most useful when the query filters on the leading columns.

### GIN indexes

GIN indexes suit values that contain many items, such as jsonb documents, arrays, and full-text search vectors.

### Partial and covering indexes

A partial index includes only rows matching a WHERE condition, which keeps it small. A covering index uses INCLUDE to store extra columns so that a query can be answered by an index-only scan.

## Performance and operations

### Reading query plans

EXPLAIN shows the planner's chosen plan. EXPLAIN ANALYZE actually runs the query and reports real timings and row counts. A sequential scan on a large table with a selective filter often means an index is missing. Large gaps between estimated and actual rows suggest stale statistics, which ANALYZE refreshes.

### Connection pooling

Each connection is served by its own backend process, so thousands of connections are expensive. A pooler such as PgBouncer lets many clients share a small number of server connections.

### Replication

Streaming replication ships WAL records to standby servers. It is asynchronous by default, so a standby can lag behind. Synchronous replication makes commits wait for a standby. Logical replication sends row-level changes for selected tables and works across major versions.

### Partitioning

Declarative partitioning splits one large table by range, list, or hash. Queries that filter on the partition key can skip irrelevant partitions, and old data can be removed quickly by dropping a partition.
