import { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

// ─── Load script helper ───────────────────────────────────────
const loadScript = (src, id) =>
  new Promise((resolve, reject) => {
    if (document.getElementById(id)) { resolve(); return; }
    const script = document.createElement('script');
    script.src = src;
    script.id = id;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });

// ─── Auth thunk helper (inline — no extra slice needed) ───────
const socialLoginAndRedirect = async ({ dispatch, provider, payload, navigate, from }) => {
  const endpoint = provider === 'google' ? '/auth/google/verify' : '/auth/facebook/verify';
  const { data } = await api.post(endpoint, payload);

  if (!data.success) throw new Error(data.message);

  // Store token (same as regular login)
  localStorage.setItem('accessToken', data.accessToken);
  localStorage.setItem('user', JSON.stringify(data.user));

  // Dispatch to Redux store
  dispatch({ type: 'auth/socialLoginSuccess', payload: data });

  const role = data.user?.role;
  const target =
    role === 'admin' ? '/admin/dashboard' :
    role === 'seller' ? '/seller/dashboard' :
    from || '/home';

  navigate(target, { replace: true });
};

// ─── Google SVG Icon ──────────────────────────────────────────
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

// ─── Facebook SVG Icon ────────────────────────────────────────
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#1877F2" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

// ─── Main SocialAuthButtons Component ─────────────────────────
export default function SocialAuthButtons({ label = 'Or continue with' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/home';

  const [googleLoading, setGoogleLoading] = useState(false);
  const [fbLoading, setFbLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [fbReady, setFbReady] = useState(false);

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const FB_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID;

  // ── Load Google Identity Services ─────────────────────────
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    loadScript('https://accounts.google.com/gsi/client', 'google-gsi-script')
      .then(() => {
        window.google?.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        setGoogleReady(true);
      })
      .catch(() => console.warn('Google Identity Services failed to load'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [GOOGLE_CLIENT_ID]);

  // ── Load Facebook SDK ──────────────────────────────────────
  useEffect(() => {
    if (!FB_APP_ID) return;
    window.fbAsyncInit = function () {
      window.FB.init({
        appId: FB_APP_ID,
        cookie: true,
        xfbml: true,
        version: 'v19.0',
      });
      setFbReady(true);
    };
    loadScript('https://connect.facebook.net/en_US/sdk.js', 'fb-sdk-script')
      .catch(() => console.warn('Facebook SDK failed to load'));
  }, [FB_APP_ID]);

  // ── Google callback (called by Google SDK after user picks account) ──
  const handleGoogleCredentialResponse = useCallback(
    async (response) => {
      if (!response?.credential) return;
      setGoogleLoading(true);
      try {
        await socialLoginAndRedirect({
          dispatch,
          provider: 'google',
          payload: { credential: response.credential },
          navigate,
          from,
        });
        toast.success('Logged in with Google! 🎉');
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Google login failed. Try again.');
      } finally {
        setGoogleLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dispatch, navigate, from]
  );

  // Reassign callback ref when component re-renders (important!)
  useEffect(() => {
    if (googleReady && window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
    }
  }, [googleReady, handleGoogleCredentialResponse, GOOGLE_CLIENT_ID]);

  const handleGoogleClick = () => {
    if (!googleReady || !window.google) {
      toast.error('Google Sign-In is loading, please try again in a moment.');
      return;
    }
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // Fallback: open account chooser popup
        window.google.accounts.id.renderButton(
          document.getElementById('google-one-tap-fallback'),
          { theme: 'outline', size: 'large', click_listener: () => {} }
        );
      }
    });
  };

  // ── Facebook login handler ─────────────────────────────────
  const handleFacebookLogin = () => {
    if (!fbReady || !window.FB) {
      toast.error('Facebook SDK is loading, please try again.');
      return;
    }
    setFbLoading(true);
    window.FB.login(
      async (response) => {
        if (response.authResponse?.accessToken) {
          try {
            await socialLoginAndRedirect({
              dispatch,
              provider: 'facebook',
              payload: { accessToken: response.authResponse.accessToken },
              navigate,
              from,
            });
            toast.success('Logged in with Facebook! 🎉');
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Facebook login failed. Try again.');
          }
        } else {
          toast.error('Facebook login was cancelled.');
        }
        setFbLoading(false);
      },
      { scope: 'public_profile,email', return_scopes: true }
    );
  };

  // Don't render if neither key is configured
  if (!GOOGLE_CLIENT_ID && !FB_APP_ID) return null;

  return (
    <div className="mt-6">
      {/* Divider */}
      <div className="relative mb-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/[0.06]" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-[#0E1424] px-4 text-slate-500 font-medium">{label}</span>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col gap-3">
        {/* Google Button */}
        {GOOGLE_CLIENT_ID && (
          <>
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={googleLoading}
              className="relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-semibold text-slate-200 transition-all duration-200 hover:border-white/[0.15] hover:bg-white/[0.06] hover:shadow-[0_0_15px_rgba(255,255,255,0.05)] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {googleLoading ? (
                <span className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {googleLoading ? 'Signing in with Google...' : 'Continue with Google'}
            </button>
            {/* Hidden div for Google One Tap fallback button */}
            <div id="google-one-tap-fallback" className="hidden" />
          </>
        )}

        {/* Facebook Button */}
        {FB_APP_ID && (
          <button
            type="button"
            onClick={handleFacebookLogin}
            disabled={fbLoading}
            className="relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-semibold text-slate-200 transition-all duration-200 hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 hover:shadow-[0_0_15px_rgba(24,119,242,0.1)] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {fbLoading ? (
              <span className="h-5 w-5 rounded-full border-2 border-white/30 border-t-[#1877F2] animate-spin" />
            ) : (
              <FacebookIcon />
            )}
            {fbLoading ? 'Signing in with Facebook...' : 'Continue with Facebook'}
          </button>
        )}
      </div>
    </div>
  );
}
