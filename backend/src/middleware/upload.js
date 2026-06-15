const multer = require('multer');
const path = require('path');
const { AppError } = require('./errorHandler');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  if (allowed.test(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only image files are allowed', 400), false);
  }
};

const sellerDocFileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|pdf/;
  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  if (allowed.test(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only image/pdf files are allowed', 400), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

exports.uploadSingle = upload.single('image');
exports.uploadMultiple = upload.array('images', 5);

const uploadSellerDocsMulter = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: sellerDocFileFilter,
});

exports.uploadSellerDocs = uploadSellerDocsMulter.fields([
  { name: 'gstProof', maxCount: 1 },
  { name: 'bankProof', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
]);
