require('dotenv').config();
const mongoose = require('mongoose');
const slugify = require('slugify');
const User = require('../models/User');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Review = require('../models/Review');
const Category = require('../models/Category');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecom';

const categories = ['Electronics', 'Fashion', 'Home', 'Books', 'Sports', 'Toys', 'Beauty', 'Grocery'];
const brands = ['Amazon', 'Samsung', 'Apple', 'Nike', 'Sony', 'LG', 'Philips', 'Boat'];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  // Drop collections to remove any stale/incorrect indexes from older schemas
  const dropIfExists = async (name) => {
    try {
      await mongoose.connection.db.dropCollection(name);
    } catch (e) {
      // ignore missing collection
    }
  };

  await dropIfExists('orders');
  await dropIfExists('reviews');
  await dropIfExists('carts');
  await dropIfExists('wishlists');
  await dropIfExists('products');
  await dropIfExists('categories');
  await dropIfExists('sellerapplications');
  await dropIfExists('sellers');
  await dropIfExists('users');

  // Ensure models are ready for inserts after drops
  await Promise.all([
    Order.createCollection(),
    Review.createCollection(),
    Cart.createCollection(),
    Wishlist.createCollection(),
    Product.createCollection(),
    Category.createCollection(),
    Seller.createCollection(),
    User.createCollection(),
  ]);

  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
    phone: '9999999999',
    emailVerified: true,
  });

  const seller1 = await Seller.create({
    name: 'Seller One',
    email: 'seller@example.com',
    password: 'seller123',
    phone: '8888888888',
    isApprovedSeller: true,
    emailVerified: true,
  });

  const seller2 = await Seller.create({
    name: 'Seller Two',
    email: 'seller2@example.com',
    password: 'seller123',
    phone: '7777777777',
    isApprovedSeller: true,
    emailVerified: true,
  });

  const customer = await User.create({
    name: 'John Doe',
    email: 'customer@example.com',
    password: 'customer123',
    role: 'user',
    phone: '9876543210',
    emailVerified: true,
  });

  const categoryDocs = await Category.insertMany(
    categories.map((name) => ({
      name,
      slug: slugify(name, { lower: true, strict: true }),
    }))
  );
  const categoryByName = new Map(categoryDocs.map((c) => [c.name, c]));

  const products = [];
  const baseTime = Date.now();
  for (let i = 0; i < 40; i++) {
    const category = categories[i % categories.length];
    const categoryDoc = categoryByName.get(category);
    const brand = brands[i % brands.length];
    const title = `${brand} ${category} Product ${i + 1}`;
    const price = 99 + Math.floor(Math.random() * 5000);
    const discount = Math.random() > 0.5 ? Math.round(price * (0.1 + Math.random() * 0.2)) : null;
    products.push({
      title,
      slug: slugify(title, { lower: true, strict: true }) + '-' + (baseTime + i),
      description: `High quality ${category.toLowerCase()} product from ${brand}. Great value for money.`,
      price,
      discountPrice: discount,
      category: categoryDoc?._id,
      brand,
      images: [
        { url: `https://picsum.photos/seed/${i + 100}/400/400`, publicId: '' },
      ],
      stock: 10 + Math.floor(Math.random() * 90),
      ratingsAverage: 3.5 + Math.random() * 1.5,
      ratingsQuantity: Math.floor(Math.random() * 100),
      sellerId: i % 2 === 0 ? seller1._id : seller2._id,
      isApproved: true,
      isPromoted: i < 5,
      isTrending: i >= 5 && i < 13,
      isDeal: i >= 13 && i < 21,
    });
  }
  await Product.insertMany(products);

  const insertedProducts = await Product.find().limit(8).lean();
  const orderItems = insertedProducts.slice(0, 3).map((p) => ({
    productId: p._id,
    name: p.title,
    quantity: 1 + Math.floor(Math.random() * 2),
    price: p.discountPrice || p.price,
    image: p.images?.[0]?.url || '',
  }));

  await Order.create({
    userId: customer._id,
    orderItems,
    shippingAddress: {
      fullName: 'John Doe',
      address: '123 Main St',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      phone: '9876543210',
    },
    paymentMethod: 'cod',
    paymentStatus: 'PAID',
    isPaid: true,
    paidAt: new Date(),
    orderStatus: 'delivered',
    totalPrice: orderItems.reduce((s, i) => s + i.price * i.quantity, 0) + 40,
    taxPrice: 20,
    shippingPrice: 40,
    isDelivered: true,
    deliveredAt: new Date(),
  });

  console.log('Seed completed.');
  console.log('Admin: admin@example.com / admin123');
  console.log('Seller: seller@example.com / seller123');
  console.log('Customer: customer@example.com / customer123');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
