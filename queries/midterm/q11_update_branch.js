// Q11 (OP10, Extended Reference). How do we update cars when BR-001 changes its name?
const newName = "Almaty Downtown";
const session = db.getMongo().startSession();
const tx = session.getDatabase(db.getName());

try {
  session.withTransaction(() => {
    const branch = tx.branches.updateOne(
      { _id: "BR-001" }, { $set: { name: newName } }
    );
    if (!branch.matchedCount) throw Error("Branch missing");
    tx.cars.updateMany(
      { "branch.branchId": "BR-001" }, { $set: { "branch.name": newName } }
    );
  });
} finally {
  session.endSession();
}

printjson(db.branches.findOne({ _id: "BR-001" }, { name: 1 }));
print("Car branch names:", db.cars.distinct("branch.name", { "branch.branchId": "BR-001" }));
