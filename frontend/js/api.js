const API_URL = 'http://localhost:3000/api';

class Api {
    static get token() {
        return localStorage.getItem('token');
    }

    static async request(endpoint, options = {}) {
        const headers = {
            ...options.headers
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        // Only set Content-Type to application/json if we're not sending FormData (like files)
        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            if (options.body && typeof options.body === 'object') {
                options.body = JSON.stringify(options.body);
            }
        }

        try {
            const response = await fetch(`${API_URL}${endpoint}`, {
                ...options,
                headers
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Something went wrong API');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth
    static login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: { email, password }
        });
    }

    static register(username, email, password) {
        return this.request('/auth/register', {
            method: 'POST',
            body: { username, email, password }
        });
    }

    // Users
    static getCurrentUser() {
        return this.request('/users/me');
    }

    static getUserProfile(userId) {
        return this.request(`/users/${userId}`);
    }

    static updateProfile(formData) {
        return this.request('/users/me', {
            method: 'PUT',
            body: formData // FormData object
        });
    }

    static toggleFollow(userId) {
        return this.request(`/users/${userId}/follow`, { method: 'POST' });
    }

    static getSuggestedUsers() {
        return this.request('/users/suggested');
    }

    static searchUsers(query) {
        return this.request(`/search/users?q=${encodeURIComponent(query)}`);
    }

    // Posts
    static createPost(formData) {
        return this.request('/posts', {
            method: 'POST',
            body: formData // FormData object
        });
    }

    static getFeed(page = 1) {
        return this.request(`/posts/feed?page=${page}`);
    }

    static getTrending() {
        return this.request('/posts/trending');
    }

    static getCarPosts() {
        return this.request('/posts/cars');
    }

    static getUserPosts(userId) {
        return this.request(`/posts/user/${userId}`);
    }

    static toggleLike(postId, reactionType = 'like') {
        return this.request(`/posts/${postId}/like`, {
            method: 'POST',
            body: { reaction_type: reactionType }
        });
    }

    static addComment(postId, content) {
        return this.request(`/posts/${postId}/comments`, {
            method: 'POST',
            body: { content }
        });
    }

    static toggleBookmark(postId) {
        return this.request(`/posts/${postId}/bookmark`, { method: 'POST' });
    }
}
