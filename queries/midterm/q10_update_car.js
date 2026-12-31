// Q10 (OP10). How can the fleet manager change the daily rate for future rentals?
printjson(db.cars.updateOne({_id:"CAR-015"}, {$set:{pricePerDay:NumberInt(23000)}}));
printjson(db.cars.findOne({_id:"CAR-015"}, {pricePerDay:1}));
