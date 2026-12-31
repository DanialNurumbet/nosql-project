// Q05 (OP5). Can staff mark confirmed rental RE-05002 as active at pickup?
const result = db.rentals.updateOne(
  { _id: "RE-05002", status: "confirmed" },
  { $set: { status: "active" } }
);
print("Rentals changed:", result.modifiedCount);
printjson(db.rentals.findOne({ _id: "RE-05002" }, { status: 1 }));
