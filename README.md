# RentoCar · Assignment 3

Advanced Databases (NoSQL) · SE2525 · Nurumbet Danial and Kusmagambetov Damir

This is the data model for topic 15, Car rental and fleet. The five fictional documents form a connected example. The repository contains the assignment materials, not a running web application.

| Path | Contents |
| --- | --- |
| `docs/a3/` | ERD and CRD in PNG and editable SVG, plus the team report |
| `data/samples/` | One MongoDB Extended JSON document per collection |
| `queries.js` | Top three operations for mongosh |
| `load_samples.js` | Optional loader for a fresh demo database |
| `tests/check.js` | Dependency-free offline checks with JavaScript test doubles |

## Offline check

From the repository root, run `node tests/check.js` with Node.js 18 or later. This checks the sample references, prices, date boundaries, statuses and query control flow. It does not execute MongoDB, reproduce simultaneous writes, validate server syntax or measure latency.

## Optional MongoDB demo

The assignment requires query design only. To run the example later, use a disposable MongoDB 6+ replica set with mongosh and permission to create collections. OP3 needs transaction support. Never run the demo on production data. Start mongosh from the repository root, connect to the test deployment, then run the following in the same session.

```javascript
load("load_samples.js")
load("queries.js")
searchCars()
carDetails()
bookCar()
searchCars()
```

The loader refuses a nonempty `rentocar_a3_demo` database. It reads dates with EJSON.parse so they become BSON dates. No file creates indexes or deletes data. The demo writes five samples and, on the first successful call to bookCar, one more rental and one counter increment. Use a fresh database for each full run.

| Operation | Expected on these fixtures |
| --- | --- |
| OP1, 13–15 January 2027 | CAR-015 is initially free. RE-05001 ends at the start of the requested interval. |
| OP2 | Toyota Camry at 20,000 KZT/day, Almaty Central. |
| OP3 | Returns RE-05002, confirmed for two days at 40,000 KZT. |
| OP1 repeated | Empty result. Another bookCar call raises Dates taken. |

## Model conventions

- Dates represent calendar boundaries at UTC midnight. Only the start is included. Requested, confirmed and active rentals block dates. The status in_service means a car can be offered, subject to the date check. Service events record past work. Set status to maintenance during downtime.
- Monetary fields are integer KZT. Each rental keeps a snapshot of the agreed rate, brand and model. The branch summary on a car is a current copy, updated when branch details change.
- All writers that can introduce a conflicting interval must first increment the same car's bookingVersion inside their transaction, recheck the dates and commit together. This includes rescheduling and reactivating bookings. OP1 is advisory. Only OP3 makes a reservation.
- IDs, dates and customer are fixed for this exercise. A real application must generate a stable unique ID per request, validate inputs and handle transaction retries. On a transient write conflict, start a new transaction and recheck. On an unknown commit result, resolve the original commit before attempting a new booking.
- Indexes in the report are proposals for the Endterm. Latency figures are targets. No benchmark is claimed.

## Course materials

Assignment 3, steps 1–5 and grading rubric. Lecture 3, *Data Schemas and Data Modelling*. *Designing Document Databases*, especially Extended Reference and Computed. The final section of the team report describes AI use.
