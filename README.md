# event-platform

## Drop test

`make drop-test`, against a running stack, resets the drop tier `nebula-x-2027-ultra-vip` to 100
tickets and sends 5,000 `POST /api/holds` from 5,000 distinct sessions, 500 at a time. Each visitor
first takes its drop token, as it would from the waiting room. The script then reads Postgres: it
passes only with exactly 100 active holds, `available = 0`, no 5xx and nothing oversold.

Three runs in a row on 2 December 2026, on a freshly built stack (MacBook with 8 GB RAM, Docker
Desktop, other builds running):

| Run | Time | 201 created | 409 sold out | 5xx | Hold p50 | Hold p95 | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 25.5 s | 100 | 4,900 | 0 | 1,716 ms | 3,993 ms | `OK 100/5000, oversold 0` |
| 2 | 25.2 s | 100 | 4,900 | 0 | 2,117 ms | 4,391 ms | `OK 100/5000, oversold 0` |
| 3 | 22.3 s | 100 | 4,900 | 0 | 1,367 ms | 4,029 ms | `OK 100/5000, oversold 0` |

```text
drop-test: nebula-x-2027-ultra-vip reset to 100 tickets
drop-test: 5000 visitors, 500 at a time, against http://localhost:3101
drop-test: 5000 requests in 22.3 s
drop-test: statuses {"201":100,"409":4900}
drop-test: 201 created 100, 409 sold out 4900
drop-test: hold latency p50 1367 ms, p95 4029 ms
drop-test: database: active holds 100, available 0, 5xx 0
OK 100/5000, oversold 0
```

Latency is mostly queueing: 500 requests in flight share 20 database connections, and every buyer
of the same tier waits for that tier's row lock. Overselling is impossible by construction: the
only statement that takes tickets is `UPDATE ... SET available = available - $2 WHERE id = $1 AND
available >= $2`, which re-checks the stock on the newest row under the lock, and
`CHECK (available >= 0)` backs it up.
