"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const get = n => JSON.parse(fs.readFileSync(path.join(root, "data/samples", n + ".json"), "utf8"),
  (_, v) => v && v.$date ? new Date(v.$date) : v);
const car = get("cars"), branch = get("branches"), person = get("customers");
const rental = get("rentals"), service = get("maintenance");
assert.deepEqual(car.branch, {branchId: branch._id, name: branch.name, city: branch.city});
assert.deepEqual(rental.car, {carId: car._id, brand: car.brand, model: car.model});
assert.equal(rental.customerId, person._id);
assert.equal(service.carId, car._id);
assert.ok(service.serviceDate < rental.startDate && person.registeredAt < rental.startDate);
assert.equal(rental.totalPrice, (rental.endDate-rental.startDate)/86400000*rental.pricePerDay);
assert.equal(car.bookingVersion, 0);
const saved = [rental];
let issued = 0, commits = 0, aborts = 0;
const hits = (r,q) => q.status.$in.includes(r.status) && r.startDate < q.startDate.$lt &&
    r.endDate > q.endDate.$gt;
const demo = {
  getName: () => "rentocar_a3_demo",
  cars: {
    aggregate(stages) {
      const [first, join, filter, last] = stages;
      const j = join.$lookup;
      assert.equal(first.$match["branch.city"], car.branch.city);
      assert.equal(first.$match.category, car.category);
      assert.equal(first.$match.status, car.status);
      assert.equal(j.localField, "_id");
      assert.equal(j.foreignField, "car.carId");
      assert.equal(j.from, "rentals");
      assert.equal(j.as, "blocks");
      assert.equal(j.pipeline[1].$limit, 1);
      assert.equal(filter.$match["blocks.0"].$exists, false);
      assert.equal(last.$project.pricePerDay, 1);
      const q = j.pipeline[0].$match;
      return { toArray: () => saved.some(r => r.car.carId === car._id && hits(r,q)) ? [] : [car] };
    },
    findOne(q, opt) { assert.equal(opt.bookingVersion,0); return q._id === car._id ? car : null; },
    findOneAndUpdate(q,update) {
      assert.equal(q.status, "in_service");
      assert.equal(update.$inc.bookingVersion, 1);
      issued++;
      return q._id === car._id && q.status === car.status ? car : null;
    }
  },
  customers: {findOne: q => q._id === person._id ? person : null},
  rentals: {
    findOne(q) { assert.ok(issued > commits); return saved.find(r => r.car.carId===q["car.carId"] && hits(r,q)); },
    insertOne(r) { assert.ok(!saved.some(x=>x._id===r._id)); saved.push(r); }
  }
};
const session = {
  getDatabase: n => {assert.equal(n, demo.getName());return demo;},
  startTransaction(opts) {assert.equal(opts.writeConcern.w,"majority");},
  commitTransaction() {commits++;}, abortTransaction() {aborts++;}, endSession() {}
};
const ctx = vm.createContext({
  ISODate: s => new Date(s), NumberInt: n => Number(n),
  db: { getSiblingDB: () => demo, getMongo: () => ({startSession: () => session}) }
});
vm.runInContext(fs.readFileSync(path.join(root,"queries.js"),"utf8"),ctx);
const q = vm.runInContext("overlap",ctx);
assert.equal(ctx.searchCars().length,1);
assert.equal(ctx.carDetails().pricePerDay,20000);
assert.equal(hits(rental,q),false);
const dates = (a,b,status="confirmed") => ({
  startDate:new Date(Date.UTC(2027,0,a)), endDate:new Date(Date.UTC(2027,0,b)),status
});
for (const [a,b] of [[12,14],[14,16],[13,15],[10,18],[13,14]]) assert.ok(hits(dates(a,b),q));
for (const [a,b] of [[10,13],[15,18]]) assert.ok(!hits(dates(a,b),q));
for (const s of ["cancelled","completed","returned"]) assert.ok(!hits(dates(12,14,s),q));
for (const s of ["requested","confirmed","active"]) assert.ok(hits(dates(12,14,s),q));
assert.equal(ctx.bookCar(),"RE-05002");
assert.equal(saved[1].totalPrice,40000);
assert.equal(saved[1].customerId,person._id);
assert.equal(saved[1].car.carId,car._id);
assert.equal(ctx.searchCars().length,0);
assert.throws(()=>ctx.bookCar(), /Dates taken/);
assert.equal(saved.length,2);
assert.equal(commits,1);assert.equal(aborts,1);
console.log("PASS: references, totals, interval boundaries, statuses, search, details, booking and repeat rejection (offline doubles).");
