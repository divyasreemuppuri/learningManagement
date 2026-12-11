const express = require('express');
const announcementController = require('../controllers/announcementController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, announcementController.getAnnouncements);

module.exports = router;
