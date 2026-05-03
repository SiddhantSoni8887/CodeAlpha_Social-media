const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const db = new sqlite3.Database('./backend/database.sqlite');

const users = [
    { username: 'car_enthusiast', email: 'car@example.com', password: 'password123', bio: 'Living life a quarter mile at a time.' },
    { username: 'suv_lover', email: 'suv@example.com', password: 'password123', bio: 'Big wheels, big heart.' },
    { username: 'speed_demon', email: 'speed@example.com', password: 'password123', bio: 'Need for speed.' },
    { username: 'luxury_rides', email: 'luxury@example.com', password: 'password123', bio: 'Ride in style.' }
];

const posts = [
    { username: 'suv_lover', content: 'The Land Rover Defender is an absolute beast off-road!', mood: 'fire' },
    { username: 'suv_lover', content: 'Nothing beats the reliability and road presence of a Toyota Fortuner. 💪', mood: 'happy' },
    { username: 'suv_lover', content: 'Ford Endeavour\'s build quality is unmatched in its segment! Miss this car.', mood: 'sad' },
    { username: 'speed_demon', content: 'Just took the Porsche 911 GT3 RS for a spin. The naturally aspirated flat-six screams! 🏎️', mood: 'excited' },
    { username: 'luxury_rides', content: 'Ferrari SF90 Stradale: 986 hp of pure Italian engineering.', mood: 'fire' },
    { username: 'speed_demon', content: 'McLaren 765LT is terrifyingly fast.', mood: 'chill' },
    { username: 'car_enthusiast', content: 'Who else thinks the classic JDM sports cars like the Supra and Skyline are better than modern ones?', mood: 'chill' },
    { username: 'car_enthusiast', content: 'Lamborghini Aventador SVJ - that V12 exhaust note is simply glorious!', mood: 'happy' }
];

async function seed() {
    const hash = await bcrypt.hash('password123', 10);

    db.serialize(() => {
        // Insert users
        const insertUser = db.prepare('INSERT INTO users (username, email, password, bio) VALUES (?, ?, ?, ?)');
        
        // Use a counter to track when all users are inserted
        let usersInserted = 0;
        
        users.forEach(u => {
            // Check if user already exists
            db.get('SELECT id FROM users WHERE email = ?', [u.email], (err, row) => {
                if (!row) {
                    insertUser.run(u.username, u.email, hash, u.bio, (err) => {
                        if (!err) console.log(`User ${u.username} inserted.`);
                        checkComplete();
                    });
                } else {
                    console.log(`User ${u.username} already exists.`);
                    checkComplete();
                }
            });
        });

        function checkComplete() {
            usersInserted++;
            if (usersInserted === users.length) {
                insertPosts();
            }
        }
    });
}

function insertPosts() {
    const insertPost = db.prepare('INSERT INTO posts (user_id, content, mood) VALUES (?, ?, ?)');
    let postsInserted = 0;

    posts.forEach(p => {
        db.get('SELECT id FROM users WHERE username = ?', [p.username], (err, row) => {
            if (row) {
                insertPost.run(row.id, p.content, p.mood, (err) => {
                    if (!err) console.log(`Post for ${p.username} inserted.`);
                    checkPostComplete();
                });
            } else {
                checkPostComplete();
            }
        });
    });

    function checkPostComplete() {
        postsInserted++;
        if (postsInserted === posts.length) {
            console.log('Seeding completed successfully!');
            db.close();
        }
    }
}

seed();
