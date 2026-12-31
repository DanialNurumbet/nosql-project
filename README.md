# RentoCar — NoSQL Midterm

Advanced Databases (NoSQL) · SE2525 · Nurumbet Danial and Kusmagambetov Damir

RentoCar is a car rental and fleet management database for five branches. It supports car searches, booking and rental history, customer registration, vehicle maintenance and monthly revenue reporting. The project implements the corrected Assignment 3 data model in MongoDB Atlas, with a small Python application.

## Repository structure

| Path | Purpose |
| --- | --- |
| `data/samples/` | Original Assignment 3 examples, kept unchanged |
| `data/generator.py` and `data/*.json` | Reproducible generator and five generated collections |
| `schema/` | Collection creation, validators and rejected insert example |
| `data/insert_branches.js` | Import branches with insertMany |
| `data/check_references.js` | Counts and orphan checks with $lookup |
| `queries/midterm/` | Q01–Q10 and supplementary Q11–Q12 |
| `app/` | Python read/write demo and dependencies |
| `docs/a3/` | Assignment 3 report and diagrams |
| `docs/midterm/` | Final CRD, UML diagrams, report, slides and screenshots |
| `tests/check.js` | Original offline sample checks |
| `load_samples.js`, `queries.js` | Legacy Assignment 3 only |

## Prerequisites

Tested on Windows 11 with Python 3.14.0, Git 2.45.1, mongosh 2.14.4, Database Tools (mongoimport) 100.20.1, Faker 37.4.0, PyMongo 4.20.3 and python-dotenv 1.2.5. Use MongoDB Atlas with a database user allowed to create collections and read/write data. MongoDB Community 8.x configured as a replica set is also suitable. Transactions in Q03 and Q11 require Atlas or a replica set. Compass is optional for viewing data.

Verify the command-line tools in PowerShell:

```powershell
py --version
git --version
mongosh --version
mongoimport --version
```

## Rebuild from an empty database

Run all commands from the repository root. Clone the repository first if necessary:

```powershell
git clone https://github.com/DanialNurumbet/nosql-project.git
cd nosql-project
```

If working in an existing clone, open its root instead. Use the branch containing the midterm implementation.

### 1. Install Python dependencies and configure the connection

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r app/requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Replace the placeholders in `.env` with the Atlas database user's credentials, cluster hostname and a dedicated empty database name (for example `rentocar`). URL-encode special characters in the credentials if needed. Keep the connection string in one unquoted KEY=value line. Ensure your current IP is permitted in Atlas. Do not commit `.env` or share credentials.

```dotenv
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/rentocar
```

Load the connection string in the same PowerShell terminal and confirm the database name and existing collection names.

```powershell
$env:MONGODB_URI = ((Get-Content .env | Where-Object { $_ -match '^MONGODB_URI=' } | Select-Object -First 1) -replace '^MONGODB_URI=', '').Trim()
if (!$env:MONGODB_URI) { throw "Set MONGODB_URI in .env" }
mongosh "$env:MONGODB_URI" --quiet --eval "print(db.getName()); printjson(db.getCollectionNames())"
```

The database must be empty before setup. If it already contains data, choose a new database name in `.env` and reload the environment variable. This preserves the previous database. For a deliberate reset of the **disposable rentocar demonstration database only**, confirm the name and that no needed data exists, then optionally run:

```powershell
mongosh "$env:MONGODB_URI" --quiet --eval "if (db.getName() !== 'rentocar') throw Error('Unexpected database name'); printjson(db.dropDatabase())"
```

This command permanently removes all data in the selected `rentocar` database.

### 2. Generate data

```powershell
.\.venv\Scripts\python.exe data/generator.py
```

The fixed seed 2525 and Faker 37.4.0 reproduce the committed dataset under the tested Python version. Generated names and identifiers are fictional. The branch/car fixtures preserve BR-001 and CAR-015. Rental dates cover past and future months, with higher sampling weights for the first five cars. The generator avoids overlapping intervals and calculates each rental's price from its duration and captured daily rate. Dates and 32-bit integers use MongoDB Extended JSON. The optional `--offline` flag produces alternate demo names without Faker and the same rental schedule; use the default mode to regenerate the submitted dataset.

| Collection | Documents | Method |
| --- | ---: | --- |
| branches | 5 | insertMany |
| cars | 50 | mongoimport |
| customers | 150 | mongoimport |
| rentals | 300 | mongoimport |
| maintenance | 75 | mongoimport |
| **Total** | **580** | |

### 3. Create validated collections and import

```powershell
function Invoke-RentoScript($file) {
    mongosh "$env:MONGODB_URI" --quiet --file "$file"
    if ($LASTEXITCODE -ne 0) { throw "Failed: $file" }
}

Invoke-RentoScript schema/create_collections.js
Invoke-RentoScript data/insert_branches.js

foreach ($name in "cars","customers","rentals","maintenance") {
    mongoimport --uri "$env:MONGODB_URI" --collection $name --file "data/$name.json" --jsonArray --stopOnError
    if ($LASTEXITCODE -ne 0) { throw "Import failed: $name" }
}
```

Do not load `load_samples.js` or `schema/demo_samples.js` into the midterm database. Those are separate sample fixtures.

### 4. Check counts, references and validation

```powershell
Invoke-RentoScript data/check_references.js
Invoke-RentoScript schema/invalid_insert.js
```

The baseline check expects 580 documents and zero missing references for cars' branches, rentals' customers and cars, and maintenance cars. The invalid insert must be rejected with code 121 because its daily rate is negative. Perform this check **before** running write queries.

### 5. Run the queries and Python application

Run the numbered queries in order in a fresh imported database. Writes use fixed demonstration IDs and are intended for one execution per rebuild. The application reads CAR-015 and registers CU-0152, avoiding the Q06 ID.

```powershell
Invoke-RentoScript queries/midterm/q01_search_cars.js
Invoke-RentoScript queries/midterm/q02_car_details.js
Invoke-RentoScript queries/midterm/q03_create_booking.js
Invoke-RentoScript queries/midterm/q04_rental_history.js
Invoke-RentoScript queries/midterm/q05_update_rental.js
Invoke-RentoScript queries/midterm/q06_register_customer.js
Invoke-RentoScript queries/midterm/q07_add_maintenance.js
Invoke-RentoScript queries/midterm/q08_maintenance_history.js
Invoke-RentoScript queries/midterm/q09_monthly_revenue.js
Invoke-RentoScript queries/midterm/q10_update_car.js
.\.venv\Scripts\python.exe app/main.py
Invoke-RentoScript queries/midterm/q11_update_branch.js
Invoke-RentoScript queries/midterm/q12_remove_demo_customer.js
```

| Query | Expected demonstration result |
| --- | --- |
| Q01 / Q02 | Available cars in Almaty; CAR-015 is Toyota Camry at 20,000 KZT/day |
| Q03 / Q05 | RE-05002 is booked for 40,000 KZT and then marked active |
| Q04 | CU-0042's five latest non-requested, non-cancelled rentals |
| Q06 / Q07 | CU-0151 registered; two new maintenance events |
| Q08 | December 2026 maintenance excluding inspections |
| Q09 | 25 completed rentals ending in June 2026, 2,442,000 KZT |
| Q10 | CAR-015 daily rate becomes 23,000 KZT |
| Python (Q02 and Q06) | Connection succeeds, car is read, CU-0152 is registered |
| Q11 | BR-001 and embedded branch names updated together |
| Q12 | Dedicated temporary customer is deleted; no test record remains |

Screenshot evidence is in `docs/midterm/screenshots/`. For a repeated full demonstration, rebuild the database instead of repeating the fixed-ID writes.

## Model conventions and limitations

- Dates use UTC calendar boundaries. A rental covers its start date up to, but excluding, its end date. Requested, confirmed and active rentals block availability. All new bookings must increment the selected car's bookingVersion and check overlapping intervals in the same transaction.
- Amounts are integer KZT. A rental stores its agreed price and car summary, preserving history when rates change. A car stores a current branch summary; Q11 updates the branch and its embedded copies transactionally.
- Q09 recognizes revenue by completion status and the end date in the selected month. It is not a full payment ledger.
- Q06, Q12 and the Python registration use 1 December 2026 as a fixed historical demonstration date. We observed that the validator's `$$NOW` comparison rejected even the current server time. A stable historical fixture avoids this issue without bypassing validation. Before production use, revisit the date rule and generate unique IDs dynamically.
- Q12 demonstrates safe cleanup of a dedicated test customer under OP6. It is not a general concurrent customer deletion workflow.
- The original latency figures are design targets. No database performance benchmark is claimed.

Optional original sample test:

```powershell
node tests/check.js
```

Run this with Node.js 18 or later. The test uses offline JavaScript doubles and does not replace MongoDB validation.

## References

Assignment 3 and Midterm Project briefs, Lecture 3 Data Schemas and Data Modelling, and MongoDB documentation. Report evidence and AI usage are documented separately.

