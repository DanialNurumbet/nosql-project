(function () {
  const fs = require("fs");
  const demo = db.getSiblingDB("rentocar_a3_demo");
  const names = ["branches", "cars", "customers", "rentals", "maintenance"];
  const docs = names.map(n => EJSON.parse(
    fs.readFileSync("data/samples/" + n + ".json", "utf8"), { relaxed: false }
  ));
  if (demo.getCollectionNames().length)
    throw Error("Use an empty rentocar_a3_demo database. No data was removed.");
  names.forEach((n, i) => demo.getCollection(n).insertOne(docs[i]));
  print("Inserted five RentoCar samples in rentocar_a3_demo.");
})();
