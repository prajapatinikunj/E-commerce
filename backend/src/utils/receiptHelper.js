const Receipt = require('../models/Receipt');

/**
 * Create or update a receipt for an order.
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {string} params.orderId - Order ID
 * @param {string} [params.paymentId] - Transaction / reference id (for online)
 * @param {number} params.amount - Total amount
 * @param {Array} params.orderItems - Order items [{ name, quantity, price }]
 * @param {'ONLINE'|'COD'} params.paymentMethod
 * @param {'SUCCESS'|'PENDING'} params.status
 */
exports.createReceipt = async ({ userId, orderId, paymentId = '', amount, orderItems, paymentMethod, status = 'SUCCESS' }) => {
  const products = (orderItems || []).map((item) => ({
    productId: item.productId || null,
    name: item.name || 'Product',
    image: item.image || '',
    price: item.price || 0,
    quantity: item.quantity || 1,
    total: (item.price || 0) * (item.quantity || 1),
  }));

  const receipt = await Receipt.findOneAndUpdate(
    { orderId },
    {
      $set: {
        userId,
        orderId,
        paymentId,
        amount,
        products,
        paymentMethod,
        status,
      },
    },
    { upsert: true, new: true }
  );
  return receipt;
};
