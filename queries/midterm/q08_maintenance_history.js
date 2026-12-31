// Q08 (OP8). Which jobs other than inspections were performed in December 2026 (UTC)?
printjson(db.maintenance.find({$and:[
  {serviceDate:{$gt:ISODate("2026-11-30T23:59:59.999Z")}},
  {serviceDate:{$lte:ISODate("2026-12-31T23:59:59.999Z")}},
  {serviceType:{$not:{$eq:"inspection"}}}
]}).sort({serviceDate:-1, _id:1}).toArray());
