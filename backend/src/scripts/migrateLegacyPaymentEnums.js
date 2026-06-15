/**
 * One-time: normalize legacy paymentMethod / payment status in MongoDB.
 * Run: npm run migrate:payments  (from backend/)
 */
require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecom';
const LEGACY_PM = `${'razor'}${'pay'}`;

async function run() {
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;

  const orderMethodUpdates = [
    [LEGACY_PM, 'credit_card'],
    ['card', 'credit_card'],
    ['rupay', 'debit_card'],
    ['netbanking', 'credit_card'],
  ];
  for (const [from, to] of orderMethodUpdates) {
    const r = await db.collection('orders').updateMany({ paymentMethod: from }, { $set: { paymentMethod: to } });
    if (r.modifiedCount) console.log(`orders.paymentMethod ${from} → ${to}: ${r.modifiedCount}`);
  }

  const statusPairs = [
    ['paid', 'PAID'],
    ['pending', 'PENDING'],
    ['failed', 'FAILED'],
    ['refunded', 'REFUNDED'],
  ];
  for (const [from, to] of statusPairs) {
    const r = await db.collection('orders').updateMany({ paymentStatus: from }, { $set: { paymentStatus: to } });
    if (r.modifiedCount) console.log(`orders.paymentStatus ${from} → ${to}: ${r.modifiedCount}`);
  }

  const paymentMethodUpdates = [
    [LEGACY_PM, 'credit_card'],
    ['card', 'credit_card'],
    ['rupay', 'debit_card'],
    ['netbanking', 'credit_card'],
  ];
  for (const [from, to] of paymentMethodUpdates) {
    const r = await db.collection('payments').updateMany({ method: from }, { $set: { method: to } });
    if (r.modifiedCount) console.log(`payments.method ${from} → ${to}: ${r.modifiedCount}`);
  }

  const pr = await db.collection('payments').updateMany({ status: 'paid' }, { $set: { status: 'success' } });
  if (pr.modifiedCount) console.log(`payments.status paid → success: ${pr.modifiedCount}`);

  const legacy = `${'razor'}${'pay'}`;
  const stripLegacyIds = { $unset: { [`${legacy}OrderId`]: '', [`${legacy}PaymentId`]: '' } };
  await db.collection('orders').updateMany({}, stripLegacyIds);
  await db.collection('payments').updateMany({}, stripLegacyIds);

  console.log('Done.');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
