const expected = {branches:5, cars:50, customers:150, rentals:300, maintenance:75};
let failed = false;
for (const [name, n] of Object.entries(expected)) {
  const count = db.getCollection(name).countDocuments({});
  print(name, count, "expected", n);
  if (count !== n) failed = true;
}
for (const [source, field, target] of [
  ["cars","branch.branchId","branches"], ["rentals","customerId","customers"],
  ["rentals","car.carId","cars"], ["maintenance","carId","cars"]
]) {
  const missing = db.getCollection(source).aggregate([
    {$lookup:{from:target, localField:field, foreignField:"_id", as:"link"}},
    {$match:{"link.0":{$exists:false}}}, {$project:{_id:1}}
  ]).toArray();
  print(source, field, "missing:", missing.length);
  if (missing.length) { printjson(missing); failed = true; }
}
if (failed) throw Error("Baseline check failed");
