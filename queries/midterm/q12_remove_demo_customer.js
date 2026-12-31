// Q12 (OP6, supplementary). Can staff remove an erroneous registration without rental history?
// Create a dedicated fictional test record, then delete only that record.
const id = "CU-0999";
const email = "cleanup999@example.invalid";
if (db.customers.findOne({ _id: id }) || db.customers.findOne({ email })) {
    throw Error("Cleanup demo ID or email is already in use");
}
if (db.rentals.findOne({ customerId: id })) {
    throw Error("Cannot remove a customer with rental history");
}
db.customers.insertOne({
    _id: id, fullName: "Cleanup Demo", email: email,
    phone: "+70001000999", drivingLicense: "DEMO000999",
    registeredAt: ISODate("2026-12-01T00:00:00Z")
});
printjson(db.customers.deleteOne({ _id: id, email: email }));
print("Test customer exists:", db.customers.countDocuments({ _id: id }));
