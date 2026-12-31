import random
import json
import sys
from datetime import date, timedelta
from pathlib import Path

SEED = 2525
rng = random.Random(SEED)
folder = Path(__file__).resolve().parent
offline = "--offline" in sys.argv
if not offline:
    from faker import Faker
    fake = Faker("en_US")
    fake.seed_instance(SEED)


def timestamp(day):
    return {"$date": day.isoformat() + "T00:00:00Z"}


def sample(name):
    return json.loads((folder / "samples" / (name + ".json")).read_text(encoding="utf-8-sig"))


branches = []
for i, city in enumerate(["Almaty", "Astana", "Shymkent", "Karaganda", "Aktobe"], 1):
    branches.append(dict(_id=f"BR-{i:03}", name=city + " Central", city=city,
                         address=f"{80+i} Abay Avenue", phone=f"+7000000010{i}"))
branches[0] = sample("branches")

models = [
    ("Toyota", "Camry", "sedan", 20000),
    ("Hyundai", "Elantra", "sedan", 17000),
    ("Kia", "Sportage", "suv", 26000),
    ("Chevrolet", "Cobalt", "sedan", 13000),
    ("Toyota", "Land Cruiser", "suv", 50000),
    ("Volkswagen", "Golf", "hatchback", 16000),
    ("Hyundai", "Staria", "van", 34000),
]
cars = []
for i in range(1, 51):
    branch = branches[(i-1) % 5]
    brand, model, category, price = rng.choice(models)
    cars.append(dict(_id=f"CAR-{i:03}", brand=brand, model=model, category=category,
                     year=rng.randint(2020, 2025), transmission="automatic",
                     seats=7 if category == "van" else 5, pricePerDay=price,
                     fuelType="diesel" if category == "van" else "petrol",
                     status="in_service", bookingVersion=0,
                     branch=dict(branchId=branch["_id"], name=branch["name"], city=branch["city"])))
cars[14] = sample("cars")
cars[-1]["status"] = "retired"
cars[-2]["status"] = "maintenance"

customers = []
first = "Ali Dana Asel Azat Amina Timur Arman Ayan Zara Mira".split()
last = "Stone Reed Park Cole Fox Bell Gray Hart Lane Snow Brook Hill West Green Wood".split()
for i in range(1, 151):
    name = first[(i-1) % 10] + " " + last[(i-1) // 10] if offline else fake.name()
    registered = date(2025, 1, 1) + timedelta(days=rng.randrange(300))
    customers.append(dict(_id=f"CU-{i:04}", fullName=name, registeredAt=timestamp(registered),
                          email=f"demo{i}@example.invalid", phone=f"+70001{i:06}", drivingLicense=f"DEMO{i:06}"))


pool = cars[:48] + cars[:5] * 4
busy = set()
rentals = []
for i in range(1, 301):
    future = i > 270
    for attempt in range(1000):
        car = rng.choice(pool)
        customer = customers[41] if i <= 6 else rng.choice(customers)
        start = (date(2027, 2, 1) if future else date(2026, 1, 1)) + timedelta(days=rng.randrange(55 if future else 347))
        days = rng.randint(1, 7)
        end = start + timedelta(days=days)
        slots = {(item["_id"], start + timedelta(days=d)) for item in (car, customer) for d in range(days)}
        if busy.isdisjoint(slots):
            busy.update(slots)
            break
    else:
        raise RuntimeError("No free interval")
    status = rng.choice(["requested", "confirmed"]) if future else ("cancelled" if i % 11 == 0 else "completed")
    rentals.append(dict(_id=f"RE-{i:05}", customerId=customer["_id"], status=status,
                        car=dict(carId=car["_id"], brand=car["brand"], model=car["model"]),
                        startDate=timestamp(start), endDate=timestamp(end),
                        pricePerDay=car["pricePerDay"], totalPrice=days * car["pricePerDay"]))

maintenance = []
for i in range(1, 76):
    day = date(2026, 1, 1) + timedelta(days=4*i)
    car = rng.choice([c for c in cars if (c["_id"], day) not in busy])
    kind = rng.choice(["oil_change", "inspection", "repair", "tire_change"])
    maintenance.append(dict(_id=f"MA-{i:05}", carId=car["_id"], serviceType=kind,
                            serviceDate=timestamp(day), cost=rng.randint(5, 90)*1000))


def extended(value):
    if isinstance(value, int):
        return {"$numberInt": str(value)}
    if isinstance(value, dict):
        return {key: extended(v) for key, v in value.items()}
    return value


for name, rows in dict(branches=branches, cars=cars, customers=customers,
                       rentals=rentals, maintenance=maintenance).items():
    assert len({row["_id"] for row in rows}) == len(rows)
    output = json.dumps([extended(row) for row in rows], indent=2, ensure_ascii=False)
    (folder / (name + ".json")).write_text(output + "\n", encoding="utf-8")
    print(name, len(rows))
