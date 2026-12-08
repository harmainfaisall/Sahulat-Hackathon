const express = require('express');
const serviceController = require('../controllers/serviceController');
const { optionalAuthenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', serviceController.getCategories);
router.get('/', optionalAuthenticate, serviceController.getServices);
router.get('/:id', serviceController.getServiceById);

module.exports = router;
