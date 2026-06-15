const Contact = require('../models/Contact');
const { AppError } = require('../middleware/errorHandler');

exports.createContact = async (req, res, next) => {
  try {
    const { name, email, message } = req.body || {};

    if (!name || !email || !message) return next(new AppError('name, email and message are required', 400));

    const contact = await Contact.create({
      name: name.toString().trim(),
      email: email.toString().trim().toLowerCase(),
      message: message.toString().trim(),
    });

    res.status(201).json({ success: true, data: contact });
  } catch (err) {
    return next(new AppError(err.message || 'Failed to submit contact message', 500));
  }
};

exports.getContacts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query || {};
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.min(50, parseInt(limit, 10) || 20);
    const skip = (p - 1) * l;

    const [contacts, total] = await Promise.all([
      Contact.find({})
        .sort('-createdAt')
        .skip(skip)
        .limit(l),
      Contact.countDocuments({}),
    ]);

    res.status(200).json({
      success: true,
      data: contacts,
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) },
    });
  } catch (err) {
    next(new AppError(err.message || 'Failed to fetch contact messages', 500));
  }
};

