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

function isStatic(id) {
    return Object.prototype.hasOwnProperty.call(STATIC_PRICES, id);
}

// Take one product's stock. Succeeds only if enough is left, so stock never goes below zero.
async function takeStock(id, quantity) {
    if (isStatic(id)) {
        try {
            await StaticStock.updateOne({ productId: id }, { $setOnInsert: { stock: DEFAULT_STATIC_STOCK } }, { upsert: true });
        } catch (e) {
            if (e.code !== 11000) throw e; // another request created it first
        }
        const r = await StaticStock.updateOne({ productId: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
        return r.modifiedCount === 1;
    }
    if (mongoose.isValidObjectId(id)) {
        const r = await Product.updateOne({ _id: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
        return r.modifiedCount === 1;
    }
    return false;
}

async function giveBackStock(id, quantity) {
    if (isStatic(id)) await StaticStock.updateOne({ productId: id }, { $inc: { stock: quantity } });
    else if (mongoose.isValidObjectId(id)) await Product.updateOne({ _id: id }, { $inc: { stock: quantity } });
}

// Reserve stock for every item, all or nothing.
async function reserveStock(items) {
    const taken = [];
    for (const item of items) {
        const id = String(item.productId);
        if (!(await takeStock(id, item.quantity))) {
            for (const t of taken) await giveBackStock(t.id, t.quantity);
            throw new Error(`${item.productName || id} just sold out or has too little stock left.`);
        }
        taken.push({ id, quantity: item.quantity });
    }
}

async function releaseStock(items) {
    for (const item of items) await giveBackStock(String(item.productId), item.quantity);
}

// Give back stock held by payments that were never completed.
async function releaseExpiredReservations() {
    const StockReservation = require('./models/StockReservation');
    for (;;) {
        const r = await StockReservation.findOneAndUpdate(
            { status: 'pending', expiresAt: { $lt: new Date() } },
            { status: 'released' }
        );
        if (!r) break;
        await releaseStock(r.items);
    }
}

module.exports = { priceCart, reserveStock, releaseStock, releaseExpiredReservations };
