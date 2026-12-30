import React, { useState, useEffect, useCallback } from 'react';
import { Flag, X, ShieldAlert, Check, Eye, MessageSquare } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';

// Status badge colours, keyed by the statuses the backend stores on the report.
const STATUS_STYLES = {
  'Pending': 'bg-amber-50 text-amber-700 border-amber-100',
  'Under Review': 'bg-blue-50 text-blue-700 border-blue-100',
  'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-100',
  'Dismissed': 'bg-slate-100 text-slate-600 border-slate-200'
};

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${STATUS_STYLES[status] || STATUS_STYLES['Pending']}`}>
    {status}
  </span>
);

// "My Reports" panel shared by the customer and owner dashboards. It only ever
// calls the reporter-scoped endpoints (/api/reports/my, /api/reports/:id), so the
// list can only contain reports submitted by the signed-in user, and the internal
// admin note is never part of the payload.
export default function MyReportsPanel({ counterpartLabel = 'User' }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/reports/my', { headers: { ...getAuthHeaders() } });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch your reports.');
      }
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Error fetching your reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Re-read the report when it is opened so the status always comes from the API.
  const openReport = async (reportId) => {
    setError('');
    try {
      const response = await fetch(`/api/reports/${reportId}`, { headers: { ...getAuthHeaders() } });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load this report.');
      }
      setSelected(data);
    } catch (err) {
      setError(err.message || 'Error loading this report.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800">My Reports</h2>
        <p className="text-slate-500 text-xs mt-1 font-medium">
          Track the status of issues you reported from your chats. Our team reviews every report.
        </p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2">
          <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        </div>
      ) : reports.length > 0 ? (
        <div className="space-y-4">
          {reports.map((report) => (
            <div key={report._id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Report #{report._id}
                  </p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                    {counterpartLabel}: {report.reportedUser?.name || 'Deleted User'}
                  </p>
                  {report.property && (
                    <p className="text-xs text-slate-500 font-medium mt-0.5 flex items-center gap-1">
                      <MessageSquare className="h-3 w-3 text-orange-400" />
                      {report.property.title}
                      {report.property.city ? ` · ${report.property.city}` : ''}
                    </p>
                  )}
                </div>
                <StatusBadge status={report.status} />
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700">Reason: {report.reason}</p>
                {report.description && (
                  <p className="text-xs text-slate-500 font-medium mt-1 break-words">{report.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-slate-400 font-medium">
                  Submitted {formatDate(report.createdAt)}
                  {report.updatedAt && report.updatedAt !== report.createdAt ? ` · Updated ${formatDate(report.updatedAt)}` : ''}
                </p>
                <button
                  onClick={() => openReport(report._id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 border border-orange-100 bg-orange-50 px-3 py-1.5 rounded-xl transition cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center shadow-sm max-w-md mx-auto mt-6">
          <Flag className="h-10 w-10 text-orange-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-base mb-1">No Reports Submitted</h3>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed font-medium">
            If something goes wrong in a chat, open the conversation menu and use "Report User". Submitted reports and their status will appear here.
          </p>
        </div>
      )}

      {/* Report details (read-only, status comes from the API) */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center px-4 py-6 overflow-y-auto"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl border border-slate-100 shadow-xl p-6 space-y-4 my-auto"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Report details"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Flag className="h-5 w-5 text-orange-500" />
                  Report #{selected._id}
                </h2>
                <p className="text-xs text-slate-500 mt-1">Submitted {formatDate(selected.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close report details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <StatusBadge status={selected.status} />
              <p className="text-[11px] text-slate-400 font-medium">Last updated {formatDate(selected.updatedAt)}</p>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reported User</dt>
                <dd className="text-right font-semibold text-slate-800">
                  {selected.reportedUser?.name || 'Deleted User'}
                  {selected.reportedUser?.role ? ` (${selected.reportedUser.role})` : ''}
                </dd>
              </div>
              {selected.property && (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property</dt>
                  <dd className="text-right font-semibold text-slate-800">
                    {selected.property.title}
                    {selected.property.city ? ` · ${selected.property.city}` : ''}
                  </dd>
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reason</dt>
                <dd className="text-right font-semibold text-slate-800">{selected.reason}</dd>
              </div>
            </dl>

            {selected.description && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Your Description</p>
                <p className="text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-3 break-words whitespace-pre-wrap">
                  {selected.description}
                </p>
              </div>
            )}

            {selected.resolutionMessage && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3.5 rounded-xl flex items-start gap-2">
                <Check className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-0.5">Resolution from RentNest</p>
                  <p className="whitespace-pre-wrap break-words">{selected.resolutionMessage}</p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {error && reports.length === 0 && (
        <div className="flex justify-center">
          <button
            onClick={fetchReports}
            className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
