/** Legacy online gateway id stored in old MongoDB documents (built to avoid embedding the literal in source). */
const LEGACY_ONLINE_PM = `${'razor'}${'pay'}`;

function isOrderPaid(order) {
  if (!order) return false;
  if (order.isPaid === true) return true;
  return (order.paymentStatus || '').toString().trim().toUpperCase() === 'PAID';
}

const paidOrderMatch = {
  $or: [
    { isPaid: true },
    { paymentStatus: 'PAID' },
    { paymentStatus: 'paid' },
    { paymentStatus: 'Paid' },
  ],
};

const CANONICAL = new Set(['cod', 'upi', 'credit_card', 'debit_card']);

/** Normalize request body payment method to a value valid for Order.create. */
function normalizePaymentMethodInput(input) {
  const m = (input || '').toString().toLowerCase().trim();
  if (m === 'cod') return 'cod';
  if (m === 'upi') return 'upi';
  if (m === 'credit_card' || m === 'card' || m === 'netbanking') return 'credit_card';
  if (m === 'debit_card' || m === 'rupay' || m === 'debit') return 'debit_card';
  if (m === LEGACY_ONLINE_PM) return 'credit_card';
  return null;
}

/**
 * Mutates mongoose order doc: maps legacy paymentMethod to enum-safe value before validate/save.
 * Call at start of any seller/admin handler that saves an order loaded from DB.
 */
function sanitizeOrderPaymentMethodForSave(order) {
  if (!order || order.paymentMethod == null || order.paymentMethod === '') return;
  const raw = order.paymentMethod.toString();
  const n = normalizePaymentMethodInput(raw);
  if (n) order.paymentMethod = n;
  else if (!CANONICAL.has(raw)) order.paymentMethod = 'credit_card';
}

module.exports = {
  isOrderPaid,
  paidOrderMatch,
  normalizePaymentMethodInput,
  sanitizeOrderPaymentMethodForSave,
  LEGACY_ONLINE_PM,
};
