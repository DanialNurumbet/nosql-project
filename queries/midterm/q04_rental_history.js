// Q04 (OP4). What are CU-0042's five latest rentals excluding requests and cancellations?
printjson(db.rentals.find({
  customerId: "CU-0042",
  $nor: [{ status: "requested" }, { status: "cancelled" }]
}, { "car.model": 1, startDate: 1, totalPrice: 1, status: 1 })
  .sort({ startDate: -1, _id: -1 }).limit(5).toArray());
