# Apache Kafka

Kafka is a distributed event streaming platform. Producers write records to topics and consumers read them. Servers in a Kafka cluster are called brokers.

## Core concepts

### Topics and partitions

A topic is split into partitions, and each partition is an append-only log. Records in a partition have increasing offsets. Ordering is guaranteed only within a partition, not across a whole topic.

### Keys and partitioning

Records with the same key go to the same partition, as long as the number of partitions does not change. Use the entity ID as the key when events for one entity must be processed in order. A very popular key creates a hot partition.

### Retention and compaction

Kafka keeps records after they are read. Retention can be limited by time or size. With log compaction, Kafka keeps at least the latest value for each key, and a record with a null value, called a tombstone, deletes the key.

## Consumers

### Consumer groups

Consumers that share a group ID divide the partitions among themselves. Each partition is read by only one consumer in a group, so consumers beyond the number of partitions sit idle. Different groups each receive all the records.

### Offset commits

A consumer records its progress by committing offsets. Committing after processing gives at-least-once delivery, so a crash can cause records to be processed again. Committing before processing gives at-most-once delivery, so records can be skipped.

### Rebalancing

When a consumer joins, leaves, or stops sending heartbeats, the group reassigns partitions. This is a rebalance. Processing that takes longer than max.poll.interval.ms gets the consumer removed from the group. Cooperative rebalancing moves only the affected partitions.

### Consumer lag

Lag is the difference between the latest offset in a partition and the group's committed offset. Growing lag means consumers cannot keep up with producers.

## Producers and durability

### Acknowledgements

The acks setting controls when a write counts as successful. With acks=0 the producer does not wait. With acks=1 only the partition leader must store the record. With acks=all every in-sync replica must have it.

### Replication and ISR

Each partition has a leader and follower replicas. The in-sync replica set (ISR) holds the replicas that are caught up. min.insync.replicas sets how many must be available for an acks=all write to succeed. A common setup is a replication factor of 3 with min.insync.replicas of 2.

### Idempotence and transactions

An idempotent producer prevents retries from writing duplicates to a partition. Transactions allow atomic writes across partitions, including consumed offsets, which enables exactly-once processing between Kafka topics. They do not make writes to external systems exactly-once.

### Batching and compression

Producers group records into batches. linger.ms waits briefly to fill a batch, trading latency for throughput. Compression with lz4 or zstd reduces network and disk use.

## Operations

### KRaft

Newer Kafka versions manage cluster metadata with KRaft, a Raft-based quorum of controllers, instead of ZooKeeper. Kafka 4.0 removed ZooKeeper support.

### Dead letter topics

A record that repeatedly fails processing can be published to a separate dead letter topic so that it does not block the rest of the partition. This is a pattern built by the application or a framework.
