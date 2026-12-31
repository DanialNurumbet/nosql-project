import os
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError, PyMongoError


def show_car(db):
    car = db.cars.find_one({"_id": "CAR-015", "status": {"$ne": "retired"}},
                           {"brand": 1, "model": 1, "pricePerDay": 1, "branch.city": 1, "year": 1, "branch.name": 1})
    if not car:
        raise SystemExit("CAR-015 missing or retired")
    print(car["brand"], car["model"], car["year"])
    print("Price per day:", car["pricePerDay"], "KZT")
    print("Location:", car["branch"]["city"], car["branch"]["name"])


def register_customer(db):
    result = db.customers.insert_one({
        "_id": "CU-0152", "fullName": "Alan Lake", "email": "demo152@example.invalid",
        "phone": "+70001000152", "drivingLicense": "DEMO000152",
        # Fixed historical timestamp for the reproducible demo (same as Q06).
        "registeredAt": datetime(2026, 12, 1, tzinfo=timezone.utc)
    })
    print("New customer registered successfully. Customer ID:", result.inserted_id)


if __name__ == "__main__":
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    uri = os.getenv("MONGODB_URI")
    if not uri:
        raise SystemExit("Set MONGODB_URI in .env")
    try:
        with MongoClient(uri, serverSelectionTimeoutMS=5000) as client:
            db = client.get_default_database("rentocar")
            db.command("ping")
            print("Connected to MongoDB successfully.")
            show_car(db)
            register_customer(db)
    except DuplicateKeyError:
        print("Customer ID, email or license already registered. No change.")
    except PyMongoError as error:
        raise SystemExit(type(error).__name__ + ": check connection, permissions and schema.") from None
