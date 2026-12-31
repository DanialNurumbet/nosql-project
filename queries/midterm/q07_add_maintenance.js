// Q07 (OP7). How can staff record two maintenance jobs together?
printjson(db.maintenance.insertMany([
  {_id:"MA-00076", carId:"CAR-015", serviceType:"repair",
   serviceDate:ISODate("2026-12-24T00:00:00Z"), cost:NumberInt(42000)},
  {_id:"MA-00077", carId:"CAR-012", serviceType:"oil_change",
   serviceDate:ISODate("2026-12-25T00:00:00Z"), cost:NumberInt(16000)}
]));
