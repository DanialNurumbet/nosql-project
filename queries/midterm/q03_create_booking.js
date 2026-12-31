// Q03 (OP3). Can CU-0042 book CAR-015 for 13-15 January 2027?
// Run on Atlas or a replica set. The IDs and dates are fixed for the demo.
const start = ISODate("2027-01-13T00:00:00Z");
const end = ISODate("2027-01-15T00:00:00Z");
const session = db.getMongo().startSession();
const tx = session.getDatabase(db.getName());

let total;
const days = (end - start) / 86400000; // milliseconds per UTC day
try {
  session.withTransaction(() => {
    // Competing bookings must write to the same car before checking the dates.
    const car = tx.cars.findOneAndUpdate(
      { _id: "CAR-015", status: "in_service" },
      { $inc: { bookingVersion: NumberInt(1) } },
      { returnDocument: "after" }
    );
    if (!car) throw Error("Car unavailable");
    if (!tx.customers.findOne({ _id: "CU-0042" })) throw Error("Customer missing");

    const conflict = tx.rentals.findOne({
      "car.carId": car._id,
      status: { $in: ["requested", "confirmed", "active"] },
      startDate: { $lt: end }, endDate: { $gt: start }
    });
    if (conflict) throw Error("Dates taken");

    total = days * car.pricePerDay;
    tx.rentals.insertOne({
      _id: "RE-05002", customerId: "CU-0042", status: "confirmed",
      car: { carId: car._id, brand: car.brand, model: car.model },
      startDate: start, endDate: end,
      pricePerDay: NumberInt(car.pricePerDay), totalPrice: NumberInt(total)
    });
  }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  print("RE-05002 confirmed for " + days + " days. Total: " + total + " KZT");
} finally {
  session.endSession();
}
