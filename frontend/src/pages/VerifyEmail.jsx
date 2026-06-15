import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import GlobalLoader from '../components/GlobalLoader';

function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState({ loading: true, success: false, message: '' });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        if (!isMounted) return;
        setState({ loading: false, success: true, message: data.message || 'Email verified.' });
      } catch (err) {
        if (!isMounted) return;
        setState({
          loading: false,
          success: false,
          message: err.response?.data?.message || 'Verification failed',
        });
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (state.loading) return <GlobalLoader />;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-md bg-white p-6 text-center shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900">
        {state.success ? 'Email verified' : 'Verification failed'}
      </h1>
      <p className="text-sm text-gray-600">{state.message}</p>
      <Link
        to="/login"
        className="mt-2 rounded bg-amazon-orange px-4 py-2.5 text-sm font-semibold text-black hover:bg-amazon-yellow"
      >
        Go to sign in
      </Link>
    </div>
  );
}

export default VerifyEmail;

