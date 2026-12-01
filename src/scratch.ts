import { retrieve } from "./retrieve";

const hits = await retrieve("What's the difference between RDB and AOF?");
for (const h of hits) {
  console.log(`\n[${h.score}] ${h.id}\n${h.content}`);
}
