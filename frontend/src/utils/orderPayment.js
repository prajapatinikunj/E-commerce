export function isOrderPaid(order) {
  if (!order) return false;
  if (order.isPaid === true) return true;
  return (order.paymentStatus ?? '').toString().trim().toUpperCase() === 'PAID';
}

export function formatOrderPaymentMethodLabel(method) {
  const m = (method || '').toString().toLowerCase();
  if (m === 'cod') return 'Cash on Delivery';
  if (m === 'upi') return 'UPI';
  if (m === 'credit_card') return 'Credit Card';
  if (m === 'debit_card') return 'Debit Card';
  return method || 'Online';
}
