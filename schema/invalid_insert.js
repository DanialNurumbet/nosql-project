// Copy an existing car. Only the price breaks a validation rule.
const badCar = db.cars.findOne({ _id: "CAR-015" });
if (!badCar) throw Error("Load CAR-015 first.");
badCar._id = "CAR-99999";
badCar.pricePerDay = NumberInt(-1);
try {
  db.cars.insertOne(badCar);
  throw Error("Unexpected success. Check the cars validator.");
} catch (error) {
  if (error.code !== 121) throw error;
  print(error.code + " " + error.message);
  print("pricePerDay = " + badCar.pricePerDay + " KZT");
  print("Saved documents: " + db.cars.countDocuments({ _id: badCar._id }));
}
