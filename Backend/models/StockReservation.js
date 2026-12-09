const mongoose = require('mongoose');

// Stock held for a buyer while they pay. It is released if the payment never completes.
const StockReservationSchema = new mongoose.Schema({
    razorpayOrderId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    items: { type: [mongoose.Schema.Types.Mixed], required: true },
    subtotal: Number,
    shipping: Number,
    grandTotal: Number,
    status: { type: String, enum: ['pending', 'consumed', 'released'], default: 'pending', index: true },
    expiresAt: { type: Date, required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model('StockReservation', StockReservationSchema);
