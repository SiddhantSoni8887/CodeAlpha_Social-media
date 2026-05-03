const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const db = new sqlite3.Database('./backend/database.sqlite');

// ─── USERS ────────────────────────────────────────────────────────────────────
const users = [
    // Existing users (safe – skipped if already present)
    { username: 'car_enthusiast',  email: 'car@example.com',      password: 'password123', bio: 'Living life a quarter mile at a time.' },
    { username: 'suv_lover',       email: 'suv@example.com',      password: 'password123', bio: 'Big wheels, big heart.' },
    { username: 'speed_demon',     email: 'speed@example.com',    password: 'password123', bio: 'Need for speed.' },
    { username: 'luxury_rides',    email: 'luxury@example.com',   password: 'password123', bio: 'Ride in style.' },

    // New users
    { username: 'defender_diaries',  email: 'defender@cars.com',  password: 'password123', bio: 'Land Rover Defender fanatic 🛡️ — mud, rock, repeat.' },
    { username: 'fortuner_king',     email: 'fortuner@cars.com',  password: 'password123', bio: 'Toyota Fortuner owner. Built tough, driven harder.' },
    { username: 'phantom_rider',     email: 'phantom@cars.com',   password: 'password123', bio: 'Rolls-Royce & Bentley connoisseur. Life is too short for an ordinary car.' },
    { username: 'hypercar_hunter',   email: 'hyper@cars.com',     password: 'password123', bio: 'Chasing 1000+ hp dreams. Bugatti, Koenigsegg, you name it.' },
    { username: 'offroad_warrior',   email: 'offroad@cars.com',   password: 'password123', bio: 'No tarmac? No problem. Mud and mountains are my runway.' },
    { username: 'garage_goals',      email: 'garage@cars.com',    password: 'password123', bio: 'Dream garage curator. Ferrari to Lamborghini — bring them all.' },
    { username: 'classiccar_raj',    email: 'classic@cars.com',   password: 'password123', bio: 'Vintage is timeless. Restoring classics one bolt at a time.' },
    { username: 'torque_tales',      email: 'torque@cars.com',    password: 'password123', bio: 'Engine notes are my music. V8, V10, V12 — I speak torque.' },
    { username: 'midnight_drives',   email: 'midnight@cars.com',  password: 'password123', bio: 'Empty highways and full fuel tanks. Living for night drives.' },
    { username: 'carreview_priya',   email: 'priya@cars.com',     password: 'password123', bio: 'Auto journalist & weekend racer. Brutally honest car reviews.' },
];

// ─── POSTS ────────────────────────────────────────────────────────────────────
const posts = [
    // ── Defender posts ─────────────────────────────────────────────────────────
    {
        username: 'defender_diaries',
        content: '🛡️ The Land Rover Defender 130 just crossed its 10,000 km off-road milestone with me. River crossings, sand dunes, rocky terrain — not a single hiccup. This beast is UNSTOPPABLE. #Defender #LandRover #OffRoad',
        mood: 'fire'
    },
    {
        username: 'defender_diaries',
        content: 'New Defender 90 V8 delivers 525 hp and hits 100 km/h in 4.9 seconds. Tell me again why you need a sports car? 😂🔥 #Defender90 #V8Power',
        mood: 'excited'
    },
    {
        username: 'offroad_warrior',
        content: 'Day 3 of the Himalayan expedition in my Defender 110. The terrain was brutal but the suspension never gave up. Ground clearance of 291mm is genuinely impressive. Adventure mode: ACTIVATED 🏔️ #Defender110 #HimalayanRoad',
        mood: 'happy'
    },
    {
        username: 'defender_diaries',
        content: 'The Defender\'s Terrain Response 2 system is straight-up witchcraft. Switched to Rock Crawl mode and it navigated the boulders like a mountain goat 🐐. Never been prouder of a machine. #LandRoverDefender #RockCrawling',
        mood: 'fire'
    },
    {
        username: 'carreview_priya',
        content: 'Honest review: Defender 110 D300 after 6 months of ownership. Interior: 9/10. Off-road capability: 10/10. Highway comfort: 8/10. Reliability: Still waiting to break it 😄. Worth every rupee. #DefenderReview',
        mood: 'chill'
    },
    {
        username: 'offroad_warrior',
        content: 'When your Defender has better WiFi connectivity and an 11.4" Pivi Pro screen than your living room, you stop caring about fuel economy 😂. Modern ruggedness done RIGHT. #DefenderTech',
        mood: 'happy'
    },

    // ── Fortuner posts ─────────────────────────────────────────────────────────
    {
        username: 'fortuner_king',
        content: '🏆 Toyota Fortuner Legender — 5 years, 90,000 kms, zero major breakdowns. Japanese reliability is not a myth, it\'s a religion. #Fortuner #Toyota #Reliability',
        mood: 'happy'
    },
    {
        username: 'fortuner_king',
        content: 'The 2024 Fortuner facelift\'s new front grille hits different 😮. That bold Lexus-like face combined with the 2.8L turbo diesel muscle = pure road dominance. #FortunerFacelift2024',
        mood: 'fire'
    },
    {
        username: 'suv_lover',
        content: 'Nothing beats cruising through highway traffic in a Fortuner GR Sport. The red accents, the blacked-out trim, the low stance — it looks mean and it drives meaner. 💪 #FortunerGR',
        mood: 'excited'
    },
    {
        username: 'offroad_warrior',
        content: 'Took the Fortuner 4WD through the Spiti Valley road and it handled every pothole, every rocky patch with zero complaints. 4WD Low mode is genuinely a life-saver up there. ⛰️ #Fortuner4WD #Spiti',
        mood: 'happy'
    },
    {
        username: 'carreview_priya',
        content: 'Comparing Fortuner vs Endeavour for a family SUV in 2024 — Fortuner wins on reliability and resale value, Endeavour wins on ride quality. What matters more to you? Drop your vote! 👇 #FortunerVsEndeavour',
        mood: 'chill'
    },
    {
        username: 'fortuner_king',
        content: 'Just crossed 1,00,000 kms in my Fortuner and the engine still pulls strong without a single drop in power. IYKYK 🙌 This is why people call it the king of the segment. #FortunerLegend #1LakhKm',
        mood: 'fire'
    },

    // ── Luxury / Hypercar posts ─────────────────────────────────────────────────
    {
        username: 'phantom_rider',
        content: '✨ Rolls-Royce Phantom Series II — the only car that makes you feel like royalty before you even turn the key. The Spirit of Ecstasy on the hood and 563 hp under the bonnet. This isn\'t a car, it\'s an experience. #RollsRoyce #Phantom',
        mood: 'happy'
    },
    {
        username: 'phantom_rider',
        content: 'Bentley Bentayga EWB — because why not have a full lounge in the back seat? 😄 The Airline Seat specification is basically Business Class on wheels. #BentleyBentayga #LuxuryLife',
        mood: 'chill'
    },
    {
        username: 'luxury_rides',
        content: 'Ferrari SF90 Stradale just dipped into the 2.5-second 0-100 club. 986 horses, hybrid powertrain, and a scream that makes your soul vibrate. Prancing horse FOREVER. 🐴🔥 #Ferrari #SF90',
        mood: 'fire'
    },
    {
        username: 'garage_goals',
        content: 'Lamborghini Revuelto — 1,001 hp, V12 + 3 electric motors. The successor to the Aventador is everything I dreamed of and more. The wing dance at startup still gives me goosebumps every time 😍 #Lamborghini #Revuelto',
        mood: 'excited'
    },
    {
        username: 'hypercar_hunter',
        content: 'Bugatti Chiron Super Sport 300+ — the first production car to break 300 mph. Let that sink in. THREE HUNDRED miles per hour on public tires. Engineering has no limits. 🚀 #Bugatti #Chiron300',
        mood: 'fire'
    },
    {
        username: 'hypercar_hunter',
        content: 'Koenigsegg Jesko Absolut has a theoretical top speed of 330 mph. It might never be officially tested but the math alone gives me anxiety 😂. Mad Swedish engineers FTW! #Koenigsegg #Jesko',
        mood: 'excited'
    },
    {
        username: 'speed_demon',
        content: 'McLaren 720S Spider with the top down at dawn — cold air, V8 roar, empty canyon road. Some mornings are just worth being alive for. 🌅 #McLaren720S #CannonballMorning',
        mood: 'happy'
    },
    {
        username: 'garage_goals',
        content: 'Dream garage update 🏠: Bay 1 — Porsche 911 GT3 Touring. Bay 2 — Ferrari Roma Spider. Bay 3 — Defender V8. Bay 4 — Rolls-Royce Ghost. Anyone else building their imaginary garage? 😄 #DreamGarage',
        mood: 'chill'
    },
    {
        username: 'phantom_rider',
        content: 'Mercedes-Maybach GLS 600 — a 630 hp luxury SUV with massaging seats, Burmester 3D surround sound, and a rear entertainment system. It\'s basically a flying first-class cabin. ✈️ #Maybach #GLS600',
        mood: 'happy'
    },
    {
        username: 'torque_tales',
        content: 'The Aston Martin DB12 is the most beautiful-sounding GT car on sale today. 671 hp twin-turbo V8 with an exhaust note that belongs in a symphony hall. 🎶 #AstonMartin #DB12',
        mood: 'fire'
    },
    {
        username: 'classiccar_raj',
        content: 'Fully restored 1972 Ferrari Dino 246 GT just rolled out of the shop. Every bolt hand-tightened, original Tipo 246 engine rebuilt from scratch. Some stories deserve to be preserved. 🇮🇹❤️ #ClassicFerrari #Dino246',
        mood: 'happy'
    },
    {
        username: 'midnight_drives',
        content: '2 AM. Deserted highway. Porsche 911 Turbo S. No traffic. Full boost. This is the purest form of freedom I know. 🌙💨 #Porsche911 #NightDrive #TurboS',
        mood: 'excited'
    },
    {
        username: 'torque_tales',
        content: 'Fun fact: The Dodge Challenger SRT Demon 170 produces 1,025 hp on E85 fuel — making it the most powerful muscle car ever built. America 🦅 does NOT mess around. #DodgeDemon170 #AmericanMuscle',
        mood: 'fire'
    },
    {
        username: 'carreview_priya',
        content: 'Spent a week with the Range Rover SV Autobiography. It\'s basically a Bentley Bentayga rival at this point — semi-aniline leather, 23" wheels, 530 hp. At ₹4.5 Cr, it\'d better be perfect. And honestly? It nearly is. #RangeRover #SV',
        mood: 'chill'
    },
];

// ─── SEED LOGIC ───────────────────────────────────────────────────────────────
async function seed() {
    console.log('\n🚗  Starting enhanced car community seed...\n');
    const hash = await bcrypt.hash('password123', 10);

    db.serialize(() => {
        const insertUser = db.prepare(
            'INSERT OR IGNORE INTO users (username, email, password, bio) VALUES (?, ?, ?, ?)'
        );

        let usersProcessed = 0;

        users.forEach(u => {
            insertUser.run(u.username, u.email, hash, u.bio, function(err) {
                if (err) {
                    console.log(`⚠️  User ${u.username}: ${err.message}`);
                } else if (this.changes > 0) {
                    console.log(`✅  User inserted: ${u.username}`);
                } else {
                    console.log(`⏭️  User already exists: ${u.username}`);
                }
                usersProcessed++;
                if (usersProcessed === users.length) {
                    insertUser.finalize();
                    insertPosts();
                }
            });
        });
    });
}

function insertPosts() {
    console.log('\n📝  Inserting posts...\n');
    const insertPost = db.prepare(
        'INSERT INTO posts (user_id, content, mood) VALUES (?, ?, ?)'
    );
    let postsProcessed = 0;

    posts.forEach(p => {
        db.get('SELECT id FROM users WHERE username = ?', [p.username], (err, row) => {
            if (row) {
                insertPost.run(row.id, p.content, p.mood, function(err) {
                    if (!err) {
                        console.log(`✅  Post added for @${p.username}: "${p.content.slice(0, 50)}..."`);
                    }
                    checkDone();
                });
            } else {
                console.log(`❌  User not found for post: @${p.username}`);
                checkDone();
            }
        });
    });

    function checkDone() {
        postsProcessed++;
        if (postsProcessed === posts.length) {
            insertPost.finalize();
            console.log('\n🎉  Seeding completed successfully!');
            console.log(`📊  Added ${users.length} users and ${posts.length} posts.\n`);
            db.close();
        }
    }
}

seed();
