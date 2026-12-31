const rows = EJSON.parse(require("fs").readFileSync("data/branches.json", "utf8"));
printjson(db.branches.insertMany(rows));
