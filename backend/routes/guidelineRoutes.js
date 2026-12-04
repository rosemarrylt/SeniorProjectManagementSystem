const express = require('express');
const router = express.Router();
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const controller = require('../controllers/guidelineController');

// Published content is readable without login.
router.get('/', controller.listPublicGuidelines);
router.get('/admin', authMiddleware, authorizeRoles('admin'), controller.listAdminGuidelines);
router.post('/', authMiddleware, authorizeRoles('admin'), controller.createGuideline);
router.put('/:id', authMiddleware, authorizeRoles('admin'), controller.updateGuideline);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), controller.deleteGuideline);
module.exports = router;
