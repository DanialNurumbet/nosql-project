// Q06 (OP6). How can an employee register a customer?

try {
    printjson(db.customers.insertOne({
        _id: "CU-0151",
        fullName: "Mira Lake",
        email: "demo151@example.invalid",
        phone: "+70001000151",
        drivingLicense: "DEMO000151",
        registeredAt: ISODate("2026-12-01T00:00:00Z")
    }));
} catch (error) {
    printjson(error.errInfo || error.errorResponse || error.message);
}