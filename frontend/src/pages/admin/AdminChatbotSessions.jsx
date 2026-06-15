import { useState, useEffect } from 'react';
import api from '../../services/api';

// ─── Session List Item ─────────────────────────────────────────
const SessionRow = ({ session, onClick, isSelected }) => {
  const roleColor = {
    user: 'bg-blue-100 text-blue-700',
    seller: 'bg-green-100 text-green-700',
    admin: 'bg-purple-100 text-purple-700',
    guest: 'bg-gray-100 text-gray-600',
  };
  return (
    <div
      onClick={() => onClick(session)}
      className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-indigo-50 transition ${
        isSelected ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColor[session.userRole]}`}>
            {session.userRole}
          </span>
          {session.flagged && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-medium">
              🚩 Flagged
            </span>
          )}
        </div>
        <span className="text-xs text-gray-400">
          {new Date(session.lastActivity).toLocaleDateString()}
        </span>
      </div>
      <div className="font-medium text-sm text-gray-800">{session.userName}</div>
      <div className="text-xs text-gray-500 mt-0.5">
        {session.totalMessages} messages • {session.pageContext || 'Unknown page'}
      </div>
    </div>
  );
};

// ─── Message Bubble (read-only) ───────────────────────────────
const AdminMsgBubble = ({ msg }) => {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
          isUser ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-gray-100 text-gray-800 rounded-tl-sm'
        }`}
        style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
      >
        {msg.content}
        <div className={`text-[10px] mt-1 ${isUser ? 'text-indigo-200 text-right' : 'text-gray-400'}`}>
          {msg.role} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

// ─── Main Admin Chatbot Panel ──────────────────────────────────
export default function AdminChatbotSessions() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [adminNote, setAdminNote] = useState('');
  const [flagging, setFlagging] = useState(false);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (roleFilter) params.role = roleFilter;
      if (flaggedOnly) params.flagged = true;
      const { data } = await api.get('/chatbot/admin/sessions', { params });
      setSessions(data.sessions || []);
      setPagination(data.pagination || {});
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/chatbot/admin/stats');
      setStats(data.stats);
    } catch {
      // silent
    }
  };

  const loadSessionDetail = async (session) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/chatbot/admin/sessions/${session.sessionId}`);
      setSelectedSession(data.session);
      setAdminNote(data.session.adminNotes || '');
    } catch {
      setSelectedSession(session);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleFlag = async () => {
    if (!selectedSession) return;
    setFlagging(true);
    try {
      const { data } = await api.patch(`/chatbot/admin/sessions/${selectedSession.sessionId}/flag`, {
        adminNotes: adminNote,
      });
      setSelectedSession((s) => ({ ...s, flagged: data.flagged, adminNotes: adminNote }));
      setSessions((prev) =>
        prev.map((s) => (s.sessionId === selectedSession.sessionId ? { ...s, flagged: data.flagged } : s))
      );
    } catch {
      // silent
    } finally {
      setFlagging(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, roleFilter, flaggedOnly]);

  return (
    <div className="p-6 min-h-screen bg-gray-50">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">AI Chatbot Monitor</h1>
      <p className="text-gray-500 text-sm mb-6">View and monitor all chatbot conversations across the platform.</p>

      {/* Stats Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Sessions', value: stats.totalSessions, colorClass: 'text-indigo-600' },
            { label: "Today's Sessions", value: stats.todaySessions, colorClass: 'text-green-600' },
            { label: 'Flagged', value: stats.flaggedSessions, colorClass: 'text-red-600' },
            {
              label: 'By Role',
              value: stats.byRole?.map((r) => `${r._id}: ${r.count}`).join(' | ') || '-',
              colorClass: 'text-purple-600',
              small: true,
            },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="text-xs text-gray-500 mb-1">{s.label}</div>
              <div className={`${s.small ? 'text-sm' : 'text-2xl'} font-bold ${s.colorClass}`}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-indigo-400"
        >
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="seller">Seller</option>
          <option value="guest">Guest</option>
          <option value="admin">Admin</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => { setFlaggedOnly(e.target.checked); setPage(1); }}
            className="accent-indigo-600"
          />
          Flagged Only
        </label>
      </div>

      {/* Main Panel */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex h-[600px]">
        {/* Session List */}
        <div className="w-72 border-r border-gray-100 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50">
            Sessions ({pagination.total || 0})
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-400 text-sm">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">No sessions found.</div>
            ) : (
              sessions.map((s) => (
                <SessionRow
                  key={s.sessionId}
                  session={s}
                  onClick={loadSessionDetail}
                  isSelected={selectedSession?.sessionId === s.sessionId}
                />
              ))
            )}
          </div>
          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-between items-center px-4 py-2 border-t border-gray-100 text-xs text-gray-500">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40"
              >
                ‹ Prev
              </button>
              <span>{page} / {pagination.pages}</span>
              <button
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages}
                className="px-2 py-1 rounded border border-gray-200 disabled:opacity-40"
              >
                Next ›
              </button>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="flex-1 flex flex-col">
          {!selectedSession ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a session to view the conversation
            </div>
          ) : detailLoading ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Loading conversation...
            </div>
          ) : (
            <>
              {/* Session Header */}
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900">{selectedSession.userName}</div>
                  <div className="text-xs text-gray-500">
                    Role: {selectedSession.userRole} • {selectedSession.totalMessages} messages • Page: {selectedSession.pageContext || '-'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${selectedSession.flagged ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                    {selectedSession.flagged ? '🚩 Flagged' : '✅ Clean'}
                  </span>
                  <button
                    onClick={handleFlag}
                    disabled={flagging}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                      selectedSession.flagged
                        ? 'border-green-300 text-green-700 hover:bg-green-50'
                        : 'border-red-300 text-red-700 hover:bg-red-50'
                    } disabled:opacity-50`}
                  >
                    {flagging ? '...' : selectedSession.flagged ? 'Unflag' : 'Flag Session'}
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-1">
                {(selectedSession.messages || []).map((msg, i) => (
                  <AdminMsgBubble key={i} msg={msg} />
                ))}
              </div>

              {/* Admin Notes */}
              <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 flex gap-2">
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Admin note (saved with flag action)..."
                  className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-400"
                />
                <button
                  onClick={handleFlag}
                  disabled={flagging}
                  className="text-sm px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
                >
                  Save Note
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
