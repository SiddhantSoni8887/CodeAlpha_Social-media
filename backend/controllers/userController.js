const db = require('../db');

exports.getCurrentUser = (req, res) => {
    db.get(`
        SELECT id, username, email, bio, profile_pic, created_at,
        (SELECT COUNT(*) FROM follows WHERE following_id = users.id) as followers_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = users.id) as following_count
        FROM users WHERE id = ?
    `, [req.user.id], (err, user) => {
        if (err || !user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    });
};

exports.getUserProfile = (req, res) => {
    const targetUserId = req.params.id;
    const currentUserId = req.user ? req.user.id : null;

    db.get(`
        SELECT id, username, bio, profile_pic, created_at,
        (SELECT COUNT(*) FROM follows WHERE following_id = users.id) as followers_count,
        (SELECT COUNT(*) FROM follows WHERE follower_id = users.id) as following_count,
        EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND following_id = users.id) as is_followed
        FROM users WHERE id = ?
    `, [currentUserId, targetUserId], (err, user) => {
        if (err || !user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    });
};

exports.updateProfile = (req, res) => {
    const { bio } = req.body;
    const userId = req.user.id;
    const profilePic = req.file ? `/uploads/${req.file.filename}` : undefined;

    let query = 'UPDATE users SET bio = ?';
    const params = [bio];

    if (profilePic) {
        query += ', profile_pic = ?';
        params.push(profilePic);
    }
    
    query += ' WHERE id = ?';
    params.push(userId);

    db.run(query, params, function(err) {
        if (err) return res.status(500).json({ error: 'Failed to update profile' });
        
        db.get('SELECT id, username, bio, profile_pic FROM users WHERE id = ?', [userId], (err, user) => {
            res.json(user);
        });
    });
};

exports.toggleFollow = (req, res) => {
    const currentUserId = req.user.id;
    const targetUserId = req.params.id;

    if (currentUserId.toString() === targetUserId.toString()) {
        return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    db.get('SELECT rowid FROM follows WHERE follower_id = ? AND following_id = ?', 
        [currentUserId, targetUserId], (err, row) => {
            const io = req.app.get('io');
            
            if (row) {
                db.run('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', 
                    [currentUserId, targetUserId], () => {
                        res.json({ message: 'Unfollowed', is_followed: false });
                });
            } else {
                db.run('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', 
                    [currentUserId, targetUserId], () => {
                        
                        io.to(targetUserId.toString()).emit('notification', {
                            type: 'follow',
                            message: `${req.user.username} started following you.`
                        });

                        res.json({ message: 'Followed', is_followed: true });
                });
            }
    });
};

exports.getSuggestedUsers = (req, res) => {
    const userId = req.user.id;
    
    // Suggest users not currently followed by the current user
    const query = `
        SELECT id, username, profile_pic, bio
        FROM users
        WHERE id != ? AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
        ORDER BY RANDOM()
        LIMIT 5
    `;

    db.all(query, [userId, userId], (err, users) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(users);
    });
};

exports.searchUsers = (req, res) => {
    const queryStr = req.query.q;
    if (!queryStr) return res.json([]);

    const searchTerm = `%${queryStr}%`;
    const currentUserId = req.user ? req.user.id : null;

    db.all(`
        SELECT id, username, profile_pic, bio,
        EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND following_id = users.id) as is_followed
        FROM users 
        WHERE username LIKE ? COLLATE NOCASE
        LIMIT 10
    `, [currentUserId, searchTerm], (err, users) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(users);
    });
};
