// Prices are decided here, never by the browser.
const mongoose = require('mongoose');
const Product = require('./models/Product');

const SHIPPING_COST = 500;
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
        if (price === undefined && mongoose.isValidObjectId(id)) {
            const product = await Product.findById(id);
            if (product) price = product.price;
        }
        if (price === undefined) throw new Error(`Unknown product: ${id}`);
        subtotal += price * quantity;
        priced.push({ ...item, quantity, productPrice: price });
    }
    return { items: priced, subtotal, shipping: SHIPPING_COST, grandTotal: subtotal + SHIPPING_COST };
}

module.exports = { priceCart };
