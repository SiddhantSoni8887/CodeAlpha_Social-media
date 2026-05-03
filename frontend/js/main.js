let currentUser = null;
let socket = null;
let currentView = 'home';
let feedPage = 1;
let isLoadingMore = false;

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    checkAuth();

    // Theme setup
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        document.querySelector('.dark-icon').style.display = 'none';
        document.querySelector('.light-icon').style.display = 'inline-block';
    }

    // No explicit auth inline listeners needed here now
    
    // Post Creation Listener
    document.getElementById('create-post-form').addEventListener('submit', handleCreatePost);
    
    // Edit Profile Listener
    document.getElementById('edit-profile-form').addEventListener('submit', handleEditProfile);
    
    // File input preview for edit profile
    document.getElementById('edit-profile-pic').addEventListener('change', function(e) {
        if(this.files && this.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                document.getElementById('edit-avatar-preview').src = e.target.result;
            }
            reader.readAsDataURL(this.files[0]);
        }
    });

    // Search Listener
    document.getElementById('search-input').addEventListener('input', debounce(handleSearch, 500));
    
    // File input name update
    document.getElementById('post-image').addEventListener('change', function(e) {
        if(this.files[0]) {
            document.getElementById('file-name-display').textContent = this.files[0].name;
        }
    });

    // Feed Scroll listener for pagination
    document.querySelector('.main-content').addEventListener('scroll', handleScroll);
});

// Authentication
async function checkAuth() {
    if (Api.token) {
        try {
            currentUser = await Api.getCurrentUser();
            initApp();
        } catch (error) {
            console.error('Invalid token', error);
            localStorage.removeItem('token');
            window.location.href = 'login.html';
        }
    } else {
        window.location.href = 'login.html';
    }
}

function initApp() {
    document.getElementById('nav-username').textContent = currentUser.username;
    const userPics = document.querySelectorAll('.curr-user-pic');
    userPics.forEach(pic => pic.src = UI.getAvatarUrl(currentUser.profile_pic));
    // modal username
    const mu = document.getElementById('modal-username');
    if (mu) mu.textContent = currentUser.username;

    // Connect WebSocket
    socket = io('http://localhost:3000');
    socket.emit('join', currentUser.id.toString());
    setupSocketListeners();

    // Load initial data
    loadFeed();
    loadSuggestions();
    loadCarFeed();
}

// Socket Listeners
function setupSocketListeners() {
    socket.on('new_post', (post) => {
        // If we are on home view, prepend the post
        if(currentView === 'home') {
            const feed = document.getElementById('feed-container');
            feed.insertAdjacentHTML('afterbegin', UI.renderPost(post));
        }
    });

    socket.on('notification', (data) => {
        UI.showNotification(data.message, 'info');
    });
}

// Routing and general handlers

function logout() {
    localStorage.removeItem('token');
    if(socket) socket.disconnect();
    window.location.reload();
}

// Navigation
function navigateTo(view) {
    currentView = view;

    // Update nav highlight
    document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
    const navEl = document.getElementById(`nav-${view}`);
    if (navEl) navEl.classList.add('active');

    // Hide/show views — clear inline styles first, then use class
    document.querySelectorAll('.view-section').forEach(v => {
        v.classList.remove('active');
        v.style.display = ''; // clear any inline overrides left by old code
    });
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');

    if (view === 'home') {
        feedPage = 1;
        document.getElementById('feed-container').innerHTML = '';
        loadFeed();
    } else if (view === 'explore') {
        loadTrending();
    } else if (view === 'cars') {
        loadCarFeed();
    } else if (view === 'profile') {
        viewProfile(currentUser.id);
    }

    document.querySelector('.main-content').scrollTop = 0;
}

// Data loading
async function loadFeed() {
    if (isLoadingMore) return;
    isLoadingMore = true;
    
    try {
        const posts = await Api.getFeed(feedPage);
        const container = document.getElementById('feed-container');
        
        if (feedPage === 1) container.innerHTML = '';
        
        if (posts.length === 0 && feedPage === 1) {
            container.innerHTML = '<p style="text-align:center; padding: 2rem; color: var(--text-secondary);">Your feed is empty. Follow some users to see their posts!</p>';
        } else {
            posts.forEach(post => {
                container.insertAdjacentHTML('beforeend', UI.renderPost(post));
            });
        }
        
        feedPage++;
    } catch (error) {
        console.error('Error loading feed', error);
    } finally {
        isLoadingMore = false;
    }
}

function handleScroll(e) {
    if (currentView !== 'home') return;
    const el = e.target;
    if (el.scrollHeight - el.scrollTop <= el.clientHeight + 100) {
        loadFeed();
    }
}

async function loadSuggestions() {
    try {
        const users = await Api.getSuggestedUsers();
        const container = document.getElementById('suggestions-container');
        container.innerHTML = users.map(u => UI.renderSuggestion(u)).join('');
    } catch (error) {
        console.error('Error loading suggestions', error);
    }
}

async function loadTrending() {
    try {
        const posts = await Api.getTrending();
        const container = document.getElementById('trending-container');
        if(posts.length === 0){
             container.innerHTML = "<p>No trending posts right now.</p>";
             return;
        }
        container.innerHTML = posts.map(p => UI.renderPost(p)).join('');
    } catch (error) {
        console.error('Error loading trending', error);
    }
}

async function loadCarFeed() {
    const container = document.getElementById('car-feed-container');
    if (!container) return;
    try {
        const posts = await Api.getCarPosts();
        if (posts.length === 0) {
            container.innerHTML = '<p style="text-align:center; color: var(--text-secondary); padding: 1rem;">No car photos yet.</p>';
            return;
        }
        container.innerHTML = posts.map(p => UI.renderCarPost(p)).join('');
    } catch (error) {
        console.error('Error loading car feed', error);
    }
}

async function viewProfile(userId) {
    try {
        const user = await Api.getUserProfile(userId);
        const posts = await Api.getUserPosts(userId);

        const container = document.getElementById('view-profile');
        container.innerHTML = UI.renderProfileView(user, userId === currentUser.id, posts);

        currentView = 'profile';

        // Use class-based toggling (NOT inline style) so navigateTo can restore views later
        document.querySelectorAll('.view-section').forEach(v => {
            v.classList.remove('active');
            v.style.display = ''; // clear any lingering inline styles
        });
        container.classList.add('active');

        // Update sidebar highlight
        document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
        const navProfile = document.getElementById('nav-profile');
        if (navProfile) navProfile.classList.add('active');

        document.querySelector('.main-content').scrollTop = 0;
    } catch(err) {
        UI.showNotification('Could not load profile', 'error');
    }
}

// Interaction Handlers
async function toggleLike(postId, btn) {
    try {
        const res = await Api.toggleLike(postId);
        const icon = btn.querySelector('i');
        const countSpan = btn.querySelector('.like-count');
        let count = parseInt(countSpan.textContent);
        
        if (res.is_liked) {
            btn.classList.add('liked');
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
            icon.classList.add('heart-pulse');
            countSpan.textContent = count + 1;
            setTimeout(() => icon.classList.remove('heart-pulse'), 300);
        } else {
            btn.classList.remove('liked');
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
            countSpan.textContent = Math.max(0, count - 1);
        }
    } catch (error) {
        console.error(error);
    }
}

async function toggleBookmark(postId, btn) {
    try {
        const res = await Api.toggleBookmark(postId);
        const icon = btn.querySelector('i');
        if (res.is_bookmarked) {
            btn.classList.add('bookmarked');
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
        } else {
            btn.classList.remove('bookmarked');
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
        }
    } catch (error) {
        console.error(error);
    }
}

async function toggleFollow(userId, btn, isProfileView = false) {
    try {
        const res = await Api.toggleFollow(userId);
        if(isProfileView) {
            const countEl = document.getElementById('followers-count');
            let count = parseInt(countEl.textContent);
            if (res.is_followed) {
                btn.textContent = 'Following';
                btn.className = 'secondary-btn glass';
                countEl.textContent = count + 1;
            } else {
                btn.textContent = 'Follow';
                btn.className = 'primary-btn';
                countEl.textContent = Math.max(0, count - 1);
            }
        } else {
             if (res.is_followed) {
                btn.textContent = 'Following';
                btn.style.background = 'var(--text-secondary)';
            } else {
                btn.textContent = 'Follow';
                btn.style.background = 'var(--accent-color)';
            }
        }
       
    } catch (error) {
        console.error(error);
    }
}

// Comments
async function toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (section.style.display === 'block') {
         section.style.display = 'none';
         return;
    }
    
    section.style.display = 'block';
    const list = document.getElementById(`comments-list-${postId}`);
    
    // Load comments dynamically
    if (list.innerHTML.trim() === '') {
        try {
            const post = await Api.request(`/posts/${postId}`);
            list.innerHTML = post.comments.map(c => UI.renderComment(c)).join('');
            
            // Listen for new comments locally
            socket.on(`new_comment_${postId}`, (comment) => {
                list.insertAdjacentHTML('beforeend', UI.renderComment(comment));
            });
        } catch(e) {
            console.error(e);
        }
    }
}

async function submitComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();
    if (!content) return;
    
    try {
        await Api.addComment(postId, content);
        input.value = '';
        // UI uses socket to update so we don't need to manually prepend
    } catch(err) {
        UI.showNotification('Failed to post comment', 'error');
    }
}

// Modals & Creation
function openCreateModal() {
    document.getElementById('create-modal').classList.add('active');
}
function closeCreateModal() {
    document.getElementById('create-modal').classList.remove('active');
}

// Edit Profile Modal
function openEditModal() {
    document.getElementById('edit-bio').value = currentUser.bio || '';
    document.getElementById('edit-avatar-preview').src = UI.getAvatarUrl(currentUser.profile_pic);
    document.getElementById('edit-profile-modal').classList.add('active');
}
function closeEditModal() {
    document.getElementById('edit-profile-modal').classList.remove('active');
}

async function handleEditProfile(e) {
    e.preventDefault();
    const bio = document.getElementById('edit-bio').value;
    const profilePic = document.getElementById('edit-profile-pic').files[0];
    
    const formData = new FormData();
    formData.append('bio', bio);
    if (profilePic) {
        formData.append('profile_pic', profilePic);
    }
    
    try {
        const btn = e.target.querySelector('button[type="submit"]');
        btn.textContent = 'Saving...';
        btn.disabled = true;
        
        const updatedUser = await Api.updateProfile(formData);
        currentUser = { ...currentUser, ...updatedUser };
        
        UI.showNotification('Profile updated successfully!', 'success');
        closeEditModal();
        
        // Refresh UI
        viewProfile(currentUser.id);
        
        // Update nav avatars
        document.querySelectorAll('.curr-user-pic').forEach(pic => pic.src = UI.getAvatarUrl(currentUser.profile_pic));
        
    } catch (error) {
        UI.showNotification(error.message, 'error');
    } finally {
        const btn = e.target.querySelector('button[type="submit"]');
        btn.textContent = 'Save Changes';
        btn.disabled = false;
    }
}

async function handleCreatePost(e) {
    e.preventDefault();
    const content = document.getElementById('post-content').value;
    const mood = document.getElementById('post-mood').value;
    const imageFile = document.getElementById('post-image').files[0];
    
    if(!content && !imageFile) {
        return UI.showNotification('Please add some text or an image.', 'error');
    }
    
    const formData = new FormData();
    if(content) formData.append('content', content);
    if(mood) formData.append('mood', mood);
    if(imageFile) formData.append('image', imageFile);
    
    try {
        const btn = e.target.querySelector('button[type="submit"]');
        btn.textContent = 'Posting...';
        btn.disabled = true;
        
        await Api.createPost(formData);
        
        // Form reset & close
        document.getElementById('post-content').value = '';
        document.getElementById('post-mood').value = '';
        document.getElementById('post-image').value = '';
        document.getElementById('file-name-display').textContent = '';
        
        closeCreateModal();
        UI.showNotification('Post creating successfully!', 'success');
        
        // Scroll to top to see it if on home (socket handles UI update)
        if(currentView === 'home') document.querySelector('.main-content').scrollTop = 0;
            
    } catch (error) {
        UI.showNotification(error.message, 'error');
    } finally {
        const btn = e.target.querySelector('button[type="submit"]');
        btn.textContent = 'Post';
        btn.disabled = false;
    }
}

// Utils
function toggleTheme() {
    const body = document.body;
    const isDark = body.classList.toggle('dark-mode');
    
    if (isDark) {
        localStorage.setItem('theme', 'dark');
        document.querySelector('.dark-icon').style.display = 'none';
        document.querySelector('.light-icon').style.display = 'inline-block';
    } else {
        localStorage.setItem('theme', 'light');
        document.querySelector('.light-icon').style.display = 'none';
        document.querySelector('.dark-icon').style.display = 'inline-block';
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

async function handleSearch(e) {
    const query = e.target.value;
    const container = document.getElementById('trending-container');
    
    if(!query.trim()) {
        loadTrending(); // fallback
        return;
    }
    
    try {
        const users = await Api.searchUsers(query);
        if(users.length === 0) {
            container.innerHTML = '<p>No users found...</p>';
            return;
        }
        // render as suggestions
        container.innerHTML = users.map(u => UI.renderSuggestion(u)).join('');
    } catch (error) {
        // ignore
    }
}
