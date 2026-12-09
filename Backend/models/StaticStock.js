const mongoose = require('mongoose');

// Stock for the products that are written directly in the HTML pages (prod-001 ...).
// Database products keep their stock on the Product document instead.
const StaticStockSchema = new mongoose.Schema({
    productId: { type: String, required: true, unique: true },
    stock: { type: Number, required: true, min: 0 }
});

module.exports = mongoose.model('StaticStock', StaticStockSchema);
