const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('./backend/database.sqlite');
db.run("UPDATE posts SET content = 'hardwork is the key to success'", (err) => {
    if (err) console.error(err);
    else console.log('Updated successfully');
});
