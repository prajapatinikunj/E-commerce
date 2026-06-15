/**
 * Numeric input validation helpers - apply maxLength/pattern across forms
 */
export const LIMITS = {
  phone: 10,
  otp: 6,
  price: 7,
  cvv: 4,
  cardNumber: 16,
  upiPin: 6,
  postalCode: 10,
};

export const restrictDigits = (value, maxDigits) => {
  const cleaned = String(value || '').replace(/\D/g, '').slice(0, maxDigits);
  return cleaned;
};

export const restrictPositiveInt = (value, max = 999999) => {
  const cleaned = String(value || '').replace(/\D/g, '');
  const num = parseInt(cleaned, 10);
  if (isNaN(num)) return '';
  return Math.min(Math.max(0, num), max).toString();
};

export const restrictPrice = (value) => {
  const s = String(value || '').replace(/[^\d.]/g, '');
  const parts = s.split('.');
  if (parts.length > 2) return parts[0] + '.' + parts.slice(1).join('');
  if (parts[1] && parts[1].length > 2) return parts[0] + '.' + parts[1].slice(0, 2);
  if (parts[0].length > LIMITS.price) return parts[0].slice(0, LIMITS.price) + (parts[1] ? '.' + parts[1] : '');
  return s;
};
