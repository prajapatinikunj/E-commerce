const { generateAccessToken, generateRefreshToken } = require('./tokenUtils');

const createSendToken = async (account, statusCode, res, options = {}) => {
  const kind = options.kind === 'seller' ? 'seller' : 'user';
  const accessToken = generateAccessToken(account._id, kind);
  const refreshToken = generateRefreshToken(account._id, kind);

  account.refreshToken = refreshToken;
  await account.save({ validateBeforeSave: false });

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  res.cookie('refreshToken', refreshToken, cookieOptions);
  res.status(statusCode).json({
    success: true,
    user: {
      id: account._id,
      name: account.name,
      email: account.email,
      role: account.role,
      phone: account.phone,
      profileImage: account.profileImage,
      isApprovedSeller: account.isApprovedSeller,
    },
    accessToken,
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
};

module.exports = createSendToken;

