const axios = require('axios');
const User = require('../models/User');
const createSendToken = require('../utils/sendToken');
const logger = require('../utils/logger');

// ─── Helper: Find or Create OAuth user ────────────────────────
const findOrCreateOAuthUser = async ({ email, name, profileImage, provider, googleId, facebookId }) => {
  // 1. Try to find by provider ID
  const providerQuery = provider === 'google'
    ? { googleId }
    : { facebookId };

  let user = await User.findOne(providerQuery);
  if (user) return { user, isNew: false };

  // 2. Try to find by email (link accounts)
  user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    // Link OAuth to existing account
    if (provider === 'google') user.googleId = googleId;
    if (provider === 'facebook') user.facebookId = facebookId;
    if (!user.profileImage && profileImage) user.profileImage = profileImage;
    user.emailVerified = true;
    await user.save({ validateBeforeSave: false });
    return { user, isNew: false };
  }

  // 3. Create new user
  const newUserData = {
    name,
    email: email.toLowerCase(),
    profileImage: profileImage || '',
    provider,
    role: 'user',
    emailVerified: true,
    phone: '',
    ...(provider === 'google' ? { googleId } : { facebookId }),
  };

  user = await User.create(newUserData);
  return { user, isNew: true };
};

// ─── Google OAuth Verify ───────────────────────────────────────
// Frontend sends the Google ID token (credential) here
exports.googleVerify = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential is required.' });
    }

    // Verify ID token with Google
    let googleData;
    try {
      const { data } = await axios.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`,
        { timeout: 10000 }
      );
      googleData = data;
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid Google token. Please try again.' });
    }

    // Validate token audience matches our app
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (clientId && googleData.aud !== clientId) {
      return res.status(401).json({ success: false, message: 'Google token audience mismatch.' });
    }

    if (!googleData.email) {
      return res.status(400).json({ success: false, message: 'Google account has no email.' });
    }

    const { user } = await findOrCreateOAuthUser({
      email: googleData.email,
      name: googleData.name || googleData.email.split('@')[0],
      profileImage: googleData.picture || '',
      provider: 'google',
      googleId: googleData.sub,
    });

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account has been blocked. Contact support.' });
    }

    logger.info(`Google OAuth login: ${user.email}`);
    return createSendToken(user, 200, res);
  } catch (err) {
    logger.error('Google OAuth error:', err);
    return res.status(500).json({ success: false, message: 'Google login failed. Please try again.' });
  }
};

// ─── Facebook OAuth Verify ─────────────────────────────────────
// Frontend sends the Facebook access token here
exports.facebookVerify = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'Facebook access token is required.' });
    }

    // Verify token with Facebook Graph API
    let fbData;
    try {
      const { data } = await axios.get(
        `https://graph.facebook.com/me`,
        {
          params: {
            access_token: accessToken,
            fields: 'id,name,email,picture.type(large)',
          },
          timeout: 10000,
        }
      );
      fbData = data;
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid Facebook token. Please try again.' });
    }

    if (!fbData.email) {
      return res.status(400).json({
        success: false,
        message: 'Facebook account has no email. Please use a Facebook account with a verified email, or register manually.',
      });
    }

    const profileImage = fbData.picture?.data?.url || '';

    const { user } = await findOrCreateOAuthUser({
      email: fbData.email,
      name: fbData.name || fbData.email.split('@')[0],
      profileImage,
      provider: 'facebook',
      facebookId: fbData.id,
    });

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account has been blocked. Contact support.' });
    }

    logger.info(`Facebook OAuth login: ${user.email}`);
    return createSendToken(user, 200, res);
  } catch (err) {
    logger.error('Facebook OAuth error:', err);
    return res.status(500).json({ success: false, message: 'Facebook login failed. Please try again.' });
  }
};
