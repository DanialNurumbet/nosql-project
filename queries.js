const fleet = db.getSiblingDB("rentocar_a3_demo");
const id = "CAR-015", customer = "CU-0042";
const start = ISODate("2027-01-13T00:00:00Z");
const end = ISODate("2027-01-15T00:00:00Z");
const overlap = {
  status: { $in: ["requested", "confirmed", "active"] },
  startDate: { $lt: end }, endDate: { $gt: start }
};

function searchCars() {
  return fleet.cars.aggregate([
    { $match: {
      "branch.city": "Almaty", category: "sedan", status: "in_service"
    } },
    { $lookup: {
      from: "rentals", localField: "_id", foreignField: "car.carId",
      pipeline: [
        { $match: overlap }, { $limit: 1 }, { $project: { _id: 1 } }
      ], as: "blocks"
    } },
    { $match: { "blocks.0": { $exists: false } } },
    { $project: {
      brand: 1, model: 1, pricePerDay: 1, branch: 1
    } }
  ]).toArray();
}
function carDetails() {
  return fleet.cars.findOne({ _id: id }, { bookingVersion: 0 });
}
function bookCar() {
  const s = db.getMongo().startSession();
  const tx = s.getDatabase(fleet.getName());
  try {
    s.startTransaction({ readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" } });
    const c = tx.cars.findOneAndUpdate(
      { _id: id, status: "in_service" },
      { $inc: { bookingVersion: NumberInt(1) } },
      { returnDocument: "after" });
    if (!c || !tx.customers.findOne({ _id: customer }))
      throw Error("Car or customer unavailable");
    if (tx.rentals.findOne({ "car.carId": id, ...overlap }))
      throw Error("Dates taken");
    const days = (end - start) / 86400000;
    if (!Number.isInteger(days) || days < 1 || days > 365)
      throw Error("Invalid duration");
    tx.rentals.insertOne({
      _id: "RE-05002", customerId: customer, status: "confirmed",
      car: { carId: id, brand: c.brand, model: c.model },
      startDate: start, endDate: end,
      pricePerDay: NumberInt(c.pricePerDay),
      totalPrice: NumberInt(days * c.pricePerDay)
    });
    s.commitTransaction();
    return "RE-05002";
  } catch (err) {
    try { s.abortTransaction(); } catch (_) {}
    throw err;
  } finally { s.endSession(); }
}
