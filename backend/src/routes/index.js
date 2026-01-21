const express = require('express');
const productController = require('../controllers/productController');
const orderController = require('../controllers/orderController');
const flashSaleController = require('../controllers/flashSaleController');

const router = express.Router();

// Product routes
router.get('/products', productController.getAllProducts);
router.get('/products/:id', productController.getProductById);

// Order routes
router.post('/orders', orderController.createOrder);
router.get('/orders', orderController.getOrders);

// Flash sale routes
router.get('/flash-sales/active', flashSaleController.getActiveFlashSales);
router.get('/flash-sales/upcoming', flashSaleController.getUpcomingFlashSales);

module.exports = router;
