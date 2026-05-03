const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./backend/database.sqlite');

// Photo posts — image_url maps to /uploads/<filename> served by Express
const photoPosts = [
    // ── Land Rover Defender ───────────────────────────────────────────────────
    {
        username: 'defender_diaries',
        content: '🛡️ No road? No problem. The Defender 110 eats muddy trails for breakfast. 291mm ground clearance, Terrain Response 2, and a heart of steel. This is what freedom looks like. #LandRoverDefender #OffRoad #Defender110',
        image_url: '/uploads/defender_offroad.png',
        mood: 'fire'
    },
    {
        username: 'offroad_warrior',
        content: '🏜️ Day 2 of the desert run — Defender 90 V8 in its element. Sand dunes, 525 hp, and zero fear. The golden hour made it look even more legendary. #Defender90V8 #DesertDrive #LandRover',
        image_url: '/uploads/defender_v8_desert.png',
        mood: 'excited'
    },

    // ── Toyota Fortuner ───────────────────────────────────────────────────────
    {
        username: 'fortuner_king',
        content: '⛰️ Fortuner Legender doing what it does best — conquering mountain passes like they\'re nothing. This view from 10,000 ft was worth every pothole. #Fortuner #MountainDrive #ToyotaFortuner',
        image_url: '/uploads/fortuner_mountain.png',
        mood: 'happy'
    },
    {
        username: 'suv_lover',
        content: '🌃 Fortuner GR Sport — the meanest-looking SUV on city roads. Red accents, blacked-out trim, neon reflections... it absolutely owns the night. 🔥 #FortunerGR #NightVibes #Toyota',
        image_url: '/uploads/fortuner_gr_night.png',
        mood: 'fire'
    },

    // ── Rolls-Royce ───────────────────────────────────────────────────────────
    {
        username: 'phantom_rider',
        content: '✨ The Rolls-Royce Phantom doesn\'t arrive — it makes an entrance. Parked outside the Grand Hyatt tonight and heads turned before I even stepped out. This is not a car, it\'s a statement. #RollsRoyce #PhantomSeries2 #LuxuryLife',
        image_url: '/uploads/rollsroyce_phantom.png',
        mood: 'happy'
    },

    // ── Ferrari ───────────────────────────────────────────────────────────────
    {
        username: 'luxury_rides',
        content: '🐴 Ferrari SF90 Stradale unleashed on the track. 986 hp, hybrid powertrain, 0-100 in 2.5 seconds. That scream from the V8 is the best soundtrack ever recorded. #Ferrari #SF90Stradale #TrackDay',
        image_url: '/uploads/ferrari_sf90.png',
        mood: 'fire'
    },

    // ── Lamborghini ───────────────────────────────────────────────────────────
    {
        username: 'garage_goals',
        content: '🌅 Lamborghini Revuelto — 1,001 hp V12 hybrid at golden hour on the coast. The wing dances, the exhaust screams, and the universe makes sense for a moment. #Lamborghini #Revuelto #SuperCar',
        image_url: '/uploads/lamborghini_revuelto.png',
        mood: 'excited'
    },

    // ── Bugatti ───────────────────────────────────────────────────────────────
    {
        username: 'hypercar_hunter',
        content: '🚀 Bugatti Chiron Super Sport on an empty runway at 5 AM. 1,600 hp. 300+ mph capability. When you\'re standing next to this, you feel the weight of human engineering genius. #Bugatti #Chiron #Hypercar',
        image_url: '/uploads/bugatti_chiron.png',
        mood: 'fire'
    },

    // ── McLaren ───────────────────────────────────────────────────────────────
    {
        username: 'speed_demon',
        content: '🌄 McLaren 720S Spider — top down, canyon roads, sunrise. Wind in your hair, 710 hp twin-turbo V8 behind you, and zero regrets ahead of you. This is living. #McLaren720S #CanyonRun #Supercar',
        image_url: '/uploads/mclaren_720s.png',
        mood: 'happy'
    },

    // ── Porsche ───────────────────────────────────────────────────────────────
    {
        username: 'midnight_drives',
        content: '🌙 2 AM. Empty highway. Porsche 911 Turbo S. Full boost. The stars above, 650 hp beneath, and the whole road to myself. Some nights remind you why you love cars. #Porsche911TurboS #NightDrive #Porsche',
        image_url: '/uploads/porsche_911_night.png',
        mood: 'chill'
    },
];

function seedPhotoPosts() {
    console.log('\n📸  Seeding photo posts...\n');
    const insertPost = db.prepare(
        'INSERT INTO posts (user_id, content, image_url, mood) VALUES (?, ?, ?, ?)'
    );
    let processed = 0;

    photoPosts.forEach(p => {
        db.get('SELECT id FROM users WHERE username = ?', [p.username], (err, row) => {
            if (row) {
                insertPost.run(row.id, p.content, p.image_url, p.mood, function(err) {
                    if (!err) {
                        console.log(`✅  Photo post added for @${p.username} → ${p.image_url}`);
                    } else {
                        console.log(`❌  Error for @${p.username}: ${err.message}`);
                    }
                    checkDone();
                });
            } else {
                console.log(`⚠️  User not found: @${p.username} — skipped`);
                checkDone();
            }
        });
    });

    function checkDone() {
        processed++;
        if (processed === photoPosts.length) {
            insertPost.finalize();
            console.log(`\n🎉  Done! Added ${photoPosts.length} photo posts.\n`);
            db.close();
        }
    }
}

seedPhotoPosts();
