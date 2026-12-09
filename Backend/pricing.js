// Prices are decided here, never by the browser.
const mongoose = require('mongoose');
const Product = require('./models/Product');
const StaticStock = require('./models/StaticStock');

const SHIPPING_COST = 500;
const DEFAULT_STATIC_STOCK = 50;
// Products hard-coded in the HTML pages (database products are looked up by _id)
const STATIC_PRICES = {
    'prod-001': 89999, 'prod-002': 129999, 'prod-003': 99999, 'prod-004': 79999,
    'prod-005': 105000, 'prod-006': 180000, 'offer-001': 75000, 'offer-002': 100000
};

async function priceCart(items) {
    if (!Array.isArray(items) || items.length === 0) throw new Error('Cart is empty.');
    let subtotal = 0;
    const priced = [];
    for (const item of items) {
        const id = String(item && item.productId);
        const quantity = Number(item && item.quantity);
        if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Invalid quantity.');
        let price = Object.prototype.hasOwnProperty.call(STATIC_PRICES, id) ? STATIC_PRICES[id] : undefined;
        let available;
        if (price !== undefined) {
            const row = await StaticStock.findOne({ productId: id });
            available = row ? row.stock : DEFAULT_STATIC_STOCK;
        } else if (mongoose.isValidObjectId(id)) {
            const product = await Product.findById(id);
            if (product) { price = product.price; available = product.stock; }
        }
        if (price === undefined) throw new Error(`Unknown product: ${id}`);
        if (available < quantity) throw new Error(`Only ${available} left in stock for ${item.productName || id}.`);
        subtotal += price * quantity;
        priced.push({ ...item, quantity, productPrice: price });
    }
    return { items: priced, subtotal, shipping: SHIPPING_COST, grandTotal: subtotal + SHIPPING_COST };
}

// Reduce stock after an order is saved. Never goes below zero.
async function reduceStock(items) {
    for (const item of items) {
        const id = String(item.productId);
        const quantity = item.quantity;
        let result;
        if (Object.prototype.hasOwnProperty.call(STATIC_PRICES, id)) {
            try {
                await StaticStock.updateOne({ productId: id }, { $setOnInsert: { stock: DEFAULT_STATIC_STOCK } }, { upsert: true });
            } catch (e) {
                if (e.code !== 11000) throw e; // another request created it first
            }
            result = await StaticStock.updateOne({ productId: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
        } else if (mongoose.isValidObjectId(id)) {
            result = await Product.updateOne({ _id: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
        }
        if (!result || result.modifiedCount !== 1) {
            console.error(`Stock not reduced for ${id} (quantity ${quantity}); check manually.`);
        }
    }
}

module.exports = { priceCart, reduceStock };
