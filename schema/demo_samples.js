// Optional practice only. For the full project, use the team's data import instead.
const fs = require("fs");
const names = ["branches", "cars", "customers", "rentals", "maintenance"];
for (const name of names) {
  if (db.getCollectionInfos({ name }).length !== 1 || db.getCollection(name).findOne()) {
    throw Error("Run create_collections.js on a fresh practice database first.");
  }
}
for (const name of names) {
  const json = fs.readFileSync("data/samples/" + name + ".json", "utf8");
  db.getCollection(name).insertOne(EJSON.parse(json, { relaxed: false }));
}
print("Loaded the five Assignment 3 samples.");
