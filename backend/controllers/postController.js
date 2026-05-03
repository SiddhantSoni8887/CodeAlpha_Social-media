const db = require('../db');

exports.createPost = (req, res) => {
    const { content, mood } = req.body;
    const userId = req.user.id;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!content && !imageUrl) {
        return res.status(400).json({ error: 'Post must contain text or an image' });
    }

    db.run('INSERT INTO posts (user_id, content, image_url, mood) VALUES (?, ?, ?, ?)',
        [userId, content, imageUrl, mood],
        function(err) {
            if (err) return res.status(500).json({ error: 'Failed to create post' });
            
            const postId = this.lastID;
            
            db.get(`
                SELECT p.*, u.username, u.profile_pic 
                FROM posts p JOIN users u ON p.user_id = u.id 
                WHERE p.id = ?`, [postId], (err, row) => {
                    if (err) return;
                    
                    // Emit via socket for real-time feed updates
                    const io = req.app.get('io');
                    io.emit('new_post', row);
                    
                    res.status(201).json(row);
            });
        }
    );
};

exports.getFeed = (req, res) => {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get posts from followed users + own posts
    const query = `
        SELECT p.*, u.username, u.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
        EXISTS(SELECT 1 FROM likes WHERE target_type = 'post' AND target_id = p.id AND user_id = ?) as is_liked,
        EXISTS(SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) as is_bookmarked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.user_id = ? OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
    `;

    db.all(query, [userId, userId, userId, userId, limit, offset], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
};

exports.getTrending = (req, res) => {
    // Trending based on likes in the last 7 days
    const query = `
        SELECT p.*, u.username, u.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.created_at >= date('now', '-7 days')
        ORDER BY like_count DESC, comment_count DESC
        LIMIT 10
    `;

    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
};

exports.toggleLike = (req, res) => {
    const postId = req.params.id;
    const userId = req.user.id;
    const { reaction_type = 'like' } = req.body;

    // Check if post exists
    db.get('SELECT user_id FROM posts WHERE id = ?', [postId], (err, post) => {
        if (err || !post) return res.status(404).json({ error: 'Post not found' });

        // Check if already liked
        db.get('SELECT id FROM likes WHERE user_id = ? AND target_type = ? AND target_id = ?', 
            [userId, 'post', postId], (err, row) => {
                const io = req.app.get('io');
                
                if (row) {
                    // Unlike
                    db.run('DELETE FROM likes WHERE id = ?', [row.id], (err) => {
                        if (err) return res.status(500).json({ error: 'Failed to unlike' });
                        res.json({ message: 'Unliked', is_liked: false });
                    });
                } else {
                    // Like
                    db.run('INSERT INTO likes (user_id, target_type, target_id, reaction_type) VALUES (?, ?, ?, ?)',
                        [userId, 'post', postId, reaction_type], function(err) {
                            if (err) return res.status(500).json({ error: 'Failed to like' });
                            
                            // Send notification to post owner if it's not their own post
                            if (post.user_id !== userId) {
                                io.to(post.user_id.toString()).emit('notification', {
                                    type: 'like',
                                    message: `${req.user.username} liked your post.`,
                                    postId: postId
                                });
                            }
                            
                            res.json({ message: 'Liked', is_liked: true, reaction: reaction_type });
                        }
                    );
                }
        });
    });
};

exports.addComment = (req, res) => {
    const postId = req.params.id;
    const userId = req.user.id;
    const { content, parent_id } = req.body;

    if (!content) return res.status(400).json({ error: 'Comment content is required' });

    db.run('INSERT INTO comments (post_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)',
        [postId, userId, content, parent_id || null], function(err) {
            if (err) return res.status(500).json({ error: 'Failed to add comment' });
            
            const commentId = this.lastID;
            
            db.get(`
                SELECT c.*, u.username, u.profile_pic 
                FROM comments c JOIN users u ON c.user_id = u.id 
                WHERE c.id = ?`, [commentId], (err, row) => {
                    
                    const io = req.app.get('io');
                    io.emit(`new_comment_${postId}`, row); // Broadcast to UI viewing this post
                    
                    // Notify post owner
                    db.get('SELECT user_id FROM posts WHERE id = ?', [postId], (err, post) => {
                        if (post && post.user_id !== userId) {
                            io.to(post.user_id.toString()).emit('notification', {
                                type: 'comment',
                                message: `${req.user.username} commented on your post.`,
                                postId: postId
                            });
                        }
                    });

                    res.status(201).json(row);
            });
        }
    );
};

exports.getPostDetails = (req, res) => {
    const postId = req.params.id;
    const userId = req.user ? req.user.id : 0; // 0 if not logged in

    const query = `
        SELECT p.*, u.username, u.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
        EXISTS(SELECT 1 FROM likes WHERE target_type = 'post' AND target_id = p.id AND user_id = ?) as is_liked,
        EXISTS(SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) as is_bookmarked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
    `;

    db.get(query, [userId, userId, postId], (err, post) => {
        if (err || !post) return res.status(404).json({ error: 'Post not found' });

        // Get comments
        db.all(`
            SELECT c.*, u.username, u.profile_pic 
            FROM comments c JOIN users u ON c.user_id = u.id 
            WHERE c.post_id = ? ORDER BY c.created_at ASC
        `, [postId], (err, comments) => {
            post.comments = comments || [];
            res.json(post);
        });
    });
};

exports.toggleBookmark = (req, res) => {
    const postId = req.params.id;
    const userId = req.user.id;

    db.get('SELECT rowid FROM bookmarks WHERE user_id = ? AND post_id = ?', [userId, postId], (err, row) => {
        if (row) {
            db.run('DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?', [userId, postId], () => {
                res.json({ message: 'Bookmark removed', is_bookmarked: false });
            });
        } else {
            db.run('INSERT INTO bookmarks (user_id, post_id) VALUES (?, ?)', [userId, postId], () => {
                res.json({ message: 'Bookmarked', is_bookmarked: true });
            });
        }
    });
};

exports.getUserPosts = (req, res) => {
    const targetUserId = req.params.userId;
    const currentUserId = req.user ? req.user.id : 0;

    const query = `
        SELECT p.*, u.username, u.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
        EXISTS(SELECT 1 FROM likes WHERE target_type = 'post' AND target_id = p.id AND user_id = ?) as is_liked,
        EXISTS(SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) as is_bookmarked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.user_id = ?
        ORDER BY p.created_at DESC
    `;

    db.all(query, [currentUserId, currentUserId, targetUserId], (err, rows) => {
         if (err) return res.status(500).json({error: 'Database Error'})
         res.json(rows);
    });
}

exports.getCarPosts = (req, res) => {
    const userId = req.user ? req.user.id : 0;
    const query = `
        SELECT p.*, u.username, u.profile_pic,
        (SELECT COUNT(*) FROM likes WHERE target_type = 'post' AND target_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
        EXISTS(SELECT 1 FROM likes WHERE target_type = 'post' AND target_id = p.id AND user_id = ?) as is_liked,
        EXISTS(SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) as is_bookmarked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.image_url IS NOT NULL AND p.image_url != ''
        ORDER BY p.created_at DESC
        LIMIT 20
    `;
    db.all(query, [userId, userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
};
