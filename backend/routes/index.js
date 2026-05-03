const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const postController = require('../controllers/postController');
const userController = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer storage configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/'));
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Auth Routes
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// User Routes — specific paths BEFORE :id param
router.get('/users/me', authenticate, userController.getCurrentUser);
router.get('/users/suggested', authenticate, userController.getSuggestedUsers);
router.get('/search/users', userController.searchUsers);
router.get('/users/:id', userController.getUserProfile);
router.put('/users/me', authenticate, upload.single('profile_pic'), userController.updateProfile);
router.post('/users/:id/follow', authenticate, userController.toggleFollow);

// Post Routes — specific paths BEFORE :id param
router.post('/posts', authenticate, upload.single('image'), postController.createPost);
router.get('/posts/feed', authenticate, postController.getFeed);
router.get('/posts/trending', postController.getTrending);
router.get('/posts/cars', authenticate, postController.getCarPosts);
router.get('/posts/user/:userId', postController.getUserPosts);
router.get('/posts/:id', postController.getPostDetails);
router.post('/posts/:id/like', authenticate, postController.toggleLike);
router.post('/posts/:id/comments', authenticate, postController.addComment);
router.post('/posts/:id/bookmark', authenticate, postController.toggleBookmark);

module.exports = router;
