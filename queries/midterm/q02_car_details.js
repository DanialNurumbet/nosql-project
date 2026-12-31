// Q02 (OP2). What are the details and daily price of CAR-015 if it is not retired?
printjson(db.cars.findOne(
  { _id: "CAR-015", status: { $ne: "retired" } },
  { brand: 1, model: 1, year: 1, pricePerDay: 1, "branch.name": 1 }
));
