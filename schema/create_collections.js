// Run once in an empty RentoCar database. No data is dropped.
if (db.getCollectionNames().length > 0) {
  throw Error("Select an empty database before creating the collections.");
}

// The same rules apply to IDs and to their copies in other documents.
const branchId = { bsonType: "string", pattern: "^BR-[0-9]{3}$" };
const carId = { bsonType: "string", pattern: "^CAR-[0-9]{3,}$" };
const customerId = { bsonType: "string", pattern: "^CU-[0-9]{4,}$" };
const phone = { bsonType: "string", pattern: "^[+]7[0-9]{10}$" };
const shortText = { bsonType: "string", minLength: 1, maxLength: 60 };
const branchName = { bsonType: "string", minLength: 1, maxLength: 80 };
const dailyRate = { bsonType: "int", minimum: 1, maximum: 1000000 };

db.createCollection("branches", {
  validationLevel: "strict", validationAction: "error",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "name", "city", "address", "phone"],
      properties: {
        _id: branchId, name: branchName, city: shortText, phone: phone,
        address: { bsonType: "string", minLength: 1, maxLength: 160 }
      }
    }
  }
});

db.createCollection("cars", {
  validationLevel: "strict", validationAction: "error",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "brand", "model", "year", "category", "transmission",
        "fuelType", "seats", "pricePerDay", "status", "bookingVersion", "branch"],
      properties: {
        _id: carId, brand: shortText, model: shortText,
        year: { bsonType: "int", minimum: 1990 },
        category: { enum: ["sedan", "suv", "hatchback", "van"] },
        transmission: { enum: ["automatic", "manual"] },
        fuelType: { enum: ["petrol", "diesel", "hybrid", "electric"] },
        seats: { bsonType: "int", minimum: 2, maximum: 9 },
        pricePerDay: dailyRate,
        status: { enum: ["in_service", "maintenance", "retired"] },
        bookingVersion: { bsonType: "int", minimum: 0 },
        branch: {
          bsonType: "object",
          required: ["branchId", "name", "city"],
          properties: { branchId: branchId, name: branchName, city: shortText }
        }
      }
    },
    $expr: { $lte: ["$year", { $add: [{ $year: "$$NOW" }, 1] }] }
  }
});

db.createCollection("customers", {
  validationLevel: "strict", validationAction: "error",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "fullName", "email", "phone", "drivingLicense", "registeredAt"],
      properties: {
        _id: customerId, phone: phone,
        fullName: { bsonType: "string", minLength: 2, maxLength: 100 },
        email: { bsonType: "string", maxLength: 254,
          pattern: "^[^A-Z@\\s]+@[^A-Z@\\s]+[.][^A-Z@\\s]+$" },
        drivingLicense: { bsonType: "string", pattern: "^[A-Z0-9]{6,20}$" },
        registeredAt: { bsonType: "date" }
      }
    },
    $expr: { $lte: ["$registeredAt", "$$NOW"] }
  }
});
db.customers.createIndex({ email: 1 }, { unique: true });
db.customers.createIndex({ drivingLicense: 1 }, { unique: true });

// Each rental covers whole UTC days. The return date is excluded.
const days = { $dateDiff: { startDate: "$startDate", endDate: "$endDate", unit: "day" } };
db.createCollection("rentals", {
  validationLevel: "strict", validationAction: "error",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "customerId", "car", "startDate", "endDate",
        "pricePerDay", "totalPrice", "status"],
      properties: {
        _id: { bsonType: "string", pattern: "^RE-[0-9]{5,}$" },
        customerId: customerId,
        car: {
          bsonType: "object", required: ["carId", "brand", "model"],
          properties: { carId: carId, brand: shortText, model: shortText }
        },
        startDate: { bsonType: "date" }, endDate: { bsonType: "date" },
        pricePerDay: dailyRate,
        totalPrice: { bsonType: "int", minimum: 1, maximum: 365000000 },
        status: { enum: ["requested", "confirmed", "active", "returned", "completed", "cancelled"] }
      }
    },
    $expr: { $and: [
      { $eq: ["$startDate", { $dateTrunc: { date: "$startDate", unit: "day" } }] },
      { $eq: ["$endDate", { $dateTrunc: { date: "$endDate", unit: "day" } }] },
      { $gte: [days, 1] }, { $lte: [days, 365] },
      { $eq: ["$totalPrice", { $multiply: [days, "$pricePerDay"] }] }
    ] }
  }
});

db.createCollection("maintenance", {
  validationLevel: "strict", validationAction: "error",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "carId", "serviceType", "serviceDate", "cost"],
      properties: {
        _id: { bsonType: "string", pattern: "^MA-[0-9]{5,}$" },
        carId: carId,
        serviceType: { enum: ["oil_change", "inspection", "repair", "tire_change"] },
        serviceDate: { bsonType: "date" },
        cost: { bsonType: "int", minimum: 0, maximum: 10000000 },
        description: { bsonType: "string", minLength: 1, maxLength: 500 }
      }
    },
    $expr: { $lte: ["$serviceDate", "$$NOW"] }
  }
});
print("Created five validated collections in " + db.getName());
