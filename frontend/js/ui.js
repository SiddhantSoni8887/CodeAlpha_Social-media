class UI {
    static getAvatarUrl(url) {
        if (!url) return 'assets/default.png';
        if (url.startsWith('http')) return url;
        if (url === 'default.png') return 'assets/default.png';
        return `http://localhost:3000${url}`;
    }

    static showNotification(msg, type = "success") {
        Toastify({
            text: msg,
            duration: 3000,
            gravity: "bottom", 
            position: "right", 
            style: {
                background: type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#6366f1'),
                borderRadius: '8px',
                fontFamily: 'Inter'
            }
        }).showToast();
    }

    static renderPost(post) {
        const timeAgo = moment(post.created_at).fromNow();
        const avatar = this.getAvatarUrl(post.profile_pic);
        const imageUrlStr = post.image_url ? `<img src="http://localhost:3000${post.image_url}" class="post-image" alt="Post Request">` : '';
        const moodStr = post.mood ? `<span class="post-mood">Feeling ${post.mood}</span>` : '';
        const isLikedClass = post.is_liked ? 'liked' : '';
        const heartIcon = post.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        
        const isBookmarkedClass = post.is_bookmarked ? 'bookmarked' : '';
        const bookmarkIcon = post.is_bookmarked ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark';

        const commentsHtml = `
            <div class="comments-section" id="comments-${post.id}">
                <div class="comments-list" id="comments-list-${post.id}"></div>
                <div class="comment-input-area mt-2">
                    <input type="text" id="comment-input-${post.id}" class="glass-input" placeholder="Write a comment...">
                    <button class="primary-btn" onclick="submitComment(${post.id})">Post</button>
                </div>
            </div>
        `;

        return `
            <div class="post-card glass" id="post-${post.id}">
                <div class="post-header">
                    <img src="${avatar}" class="profile-pic medium" alt="${post.username}">
                    <div class="post-author-info">
                        <h4 onclick="viewProfile(${post.user_id})">${post.username}</h4>
                        <span class="post-time">${timeAgo}</span>
                    </div>
                </div>
                <div class="post-content">
                    ${moodStr}
                    <p>${post.content || ''}</p>
                    ${imageUrlStr}
                </div>
                <div class="post-actions">
                    <button class="action-btn ${isLikedClass}" onclick="toggleLike(${post.id}, this)">
                        <i class="${heartIcon}"></i> <span class="like-count">${post.like_count || 0}</span>
                    </button>
                    <button class="action-btn" onclick="toggleComments(${post.id})">
                        <i class="fa-regular fa-comment"></i> <span class="comment-count">${post.comment_count || 0}</span>
                    </button>
                    <button class="action-btn ${isBookmarkedClass}" onclick="toggleBookmark(${post.id}, this)">
                        <i class="${bookmarkIcon}"></i>
                    </button>
                </div>
                ${commentsHtml}
            </div>
        `;
    }

    static renderCarPost(post) {
        const timeAgo = moment(post.created_at).fromNow();
        const avatar = this.getAvatarUrl(post.profile_pic);
        const imageUrl = post.image_url ? `http://localhost:3000${post.image_url}` : null;
        const isLikedClass = post.is_liked ? 'liked' : '';
        const heartIcon = post.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        const isBookmarkedClass = post.is_bookmarked ? 'bookmarked' : '';
        const bookmarkIcon = post.is_bookmarked ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark';
        const moodEmoji = { fire: '🔥', happy: '😊', excited: '🤩', chill: '😎', sad: '😢' }[post.mood] || '';

        const commentsHtml = `
            <div class="comments-section" id="comments-${post.id}">
                <div class="comments-list" id="comments-list-${post.id}"></div>
                <div class="comment-input-area mt-2">
                    <input type="text" id="comment-input-${post.id}" class="glass-input" placeholder="Write a comment...">
                    <button class="primary-btn" onclick="submitComment(${post.id})">Post</button>
                </div>
            </div>
        `;

        if (!imageUrl) return this.renderPost(post);

        return `
            <div class="car-post-card glass" id="post-${post.id}">
                <div class="car-post-img-wrap">
                    <img src="${imageUrl}" class="car-post-img" alt="${post.content ? post.content.slice(0,40) : 'Car photo'}" loading="lazy">
                    <div class="car-post-img-overlay"></div>
                    <div class="car-post-top-info">
                        <div class="car-post-author" onclick="viewProfile(${post.user_id})">
                            <img src="${avatar}" class="profile-pic small" alt="${post.username}">
                            <div>
                                <span class="car-post-username">@${post.username}</span>
                                <span class="car-post-time">${timeAgo}</span>
                            </div>
                        </div>
                        ${moodEmoji ? `<span class="car-mood-badge">${moodEmoji}</span>` : ''}
                    </div>
                </div>
                <div class="car-post-body">
                    <p class="car-post-caption">${post.content || ''}</p>
                    <div class="post-actions">
                        <button class="action-btn ${isLikedClass}" onclick="toggleLike(${post.id}, this)">
                            <i class="${heartIcon}"></i> <span class="like-count">${post.like_count || 0}</span>
                        </button>
                        <button class="action-btn" onclick="toggleComments(${post.id})">
                            <i class="fa-regular fa-comment"></i> <span class="comment-count">${post.comment_count || 0}</span>
                        </button>
                        <button class="action-btn ${isBookmarkedClass}" onclick="toggleBookmark(${post.id}, this)">
                            <i class="${bookmarkIcon}"></i>
                        </button>
                    </div>
                    ${commentsHtml}
                </div>
            </div>
        `;
    }

    static renderSuggestion(user) {
        const avatar = this.getAvatarUrl(user.profile_pic);
        return `
            <div class="suggestion-card">
                <div class="suggestion-info" onclick="viewProfile(${user.id})">
                    <img src="${avatar}" class="profile-pic small" alt="${user.username}">
                    <div>
                        <h5>${user.username}</h5>
                    </div>
                </div>
                <button class="primary-btn btn-small" style="padding: 5px 10px; font-size: 0.8rem;" onclick="toggleFollow(${user.id}, this)">Follow</button>
            </div>
        `;
    }

    static renderComment(comment) {
        const timeAgo = moment(comment.created_at).fromNow();
        return `
            <div class="comment">
                <div class="comment-body">
                    <strong>${comment.username}</strong> ${comment.content}
                </div>
                <span style="font-size: 0.7rem; color: var(--text-secondary); align-self: center;">${timeAgo}</span>
            </div>
        `;
    }

    static renderProfileView(user, isCurrentUser, posts) {
        const avatar = this.getAvatarUrl(user.profile_pic);
        const joinDate = moment(user.created_at).format('MMMM YYYY');
        
        let actionBtn = '';
        if (isCurrentUser) {
            actionBtn = `<button class="primary-btn" onclick="openEditModal()">Edit Profile</button>`;
        } else {
            const btnText = user.is_followed ? 'Following' : 'Follow';
            const btnClass = user.is_followed ? 'secondary-btn glass' : 'primary-btn';
            actionBtn = `<button class="${btnClass}" onclick="toggleFollow(${user.id}, this, true)">${btnText}</button>`;
        }

        let postsHtml = posts.map(p => this.renderPost(p)).join('');
        if(posts.length === 0) postsHtml = `<p style="text-align:center; color: var(--text-secondary); padding: 2rem;">No posts yet.</p>`;

        return `
            <div class="profile-header glass">
                <img src="${avatar}" class="profile-pic large" alt="${user.username}">
                <div class="profile-info-content">
                    <h2>${user.username}</h2>
                    <div class="profile-stats">
                        <span><strong>${posts.length}</strong> Posts</span>
                        <span><strong id="followers-count">${user.followers_count || 0}</strong> Followers</span>
                        <span><strong>${user.following_count || 0}</strong> Following</span>
                    </div>
                    <p class="profile-bio">${user.bio || 'No bio yet.'}</p>
                    <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 15px;">Joined ${joinDate}</p>
                    ${actionBtn}
                </div>
            </div>
            
            <div class="profile-posts">
                <h3>Posts</h3>
                <div class="feed mt-2">
                    ${postsHtml}
                </div>
            </div>
        `;
    }
}
