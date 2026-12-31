// Q01 (OP1). Which sedans or SUVs are free in Almaty on 13-15 January 2027?
const start = ISODate("2027-01-13T00:00:00Z");
const end = ISODate("2027-01-15T00:00:00Z");

printjson(db.cars.aggregate([
  { $match: {
    "branch.city": "Almaty", status: "in_service",
    $or: [{ category: "sedan" }, { category: "suv" }]
  } },
  { $lookup: {
    from: "rentals", localField: "_id", foreignField: "car.carId",
    pipeline: [
      { $match: {
        status: { $in: ["requested", "confirmed", "active"] },
        startDate: { $lt: end }, endDate: { $gt: start }
      } },
      { $limit: 1 }
    ],
    as: "conflicts"
  } },
  // Keep the car only if no conflicting rental was found.
  { $match: { "conflicts.0": { $exists: false } } },
  { $project: { brand: 1, model: 1, pricePerDay: 1 } },
  { $sort: { pricePerDay: 1, _id: 1 } }
]).toArray());
