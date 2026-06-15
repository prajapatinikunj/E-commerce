import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

function AdminContacts() {
  const [state, setState] = useState({ loading: true, messages: [] });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const { data } = await api.get('/contact');
        if (!isMounted) return;
        setState({ loading: false, messages: data?.data || [] });
      } catch (err) {
        if (!isMounted) return;
        toast.error(err.response?.data?.message || 'Failed to load contact messages');
        setState({ loading: false, messages: [] });
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  if (state.loading) {
    return (
      <div className="rounded-md bg-white p-4 text-sm text-gray-900 shadow-sm">
        <div className="h-6 w-56 animate-pulse rounded bg-slate-100" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md bg-white p-6 shadow-sm">
      <h1 className="text-lg font-semibold text-slate-900">Contact Messages</h1>
      <p className="mt-1 text-sm text-slate-600">Messages submitted by customers.</p>

      {state.messages.length === 0 ? (
        <div className="mt-6 rounded-xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
          No contact messages found.
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {state.messages.map((m) => (
            <div
              key={m._id}
              className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 transition hover:bg-slate-100"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">
                  {m.name} <span className="ml-2 text-xs font-normal text-slate-500">({m.email})</span>
                </div>
                <div className="text-xs text-slate-500">{new Date(m.createdAt).toLocaleString()}</div>
              </div>
              <div className="mt-2 text-sm text-slate-700 whitespace-pre-wrap">{m.message}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminContacts;

