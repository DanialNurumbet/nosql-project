// Q09 (OP9). What revenue came from completed rentals ending in June 2026 (UTC)?
printjson(db.rentals.aggregate([
  {$match:{status:"completed", endDate:{
    $gte:ISODate("2026-06-01T00:00:00Z"), $lt:ISODate("2026-07-01T00:00:00Z")
  }}},
  {$group:{_id:"2026-06", rentals:{$sum:1}, revenueKZT:{$sum:"$totalPrice"}}}
]).toArray());
