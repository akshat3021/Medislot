import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  ShieldIcon,
  SearchIcon,
  ClockIcon,
  ActivityIcon,
  RefreshCwIcon,
} from './Icons';

export default function AuditView({ setMessage }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadAudit = async () => {
    setLoading(true);
    try {
      const data = await api('/audit');
      setLogs(data || []);
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (log.username && log.username.toLowerCase().includes(q)) ||
      (log.action && log.action.toLowerCase().includes(q)) ||
      (log.detail && log.detail.toLowerCase().includes(q)) ||
      (log.at && log.at.toLowerCase().includes(q))
    );
  });

  const getActionBadgeClass = (action) => {
    switch (action) {
      case 'login':
        return 'badge-info';
      case 'login-failed':
        return 'badge-danger';
      case 'book':
        return 'badge-success';
      case 'cancel':
        return 'badge-danger';
      case 'waitlist':
        return 'badge-warning';
      case 'icu-request':
        return 'badge-emergency';
      case 'icu-discharge':
        return 'badge-admin';
      default:
        return 'badge-neutral';
    }
  };

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">System Audit Log</h2>
          <p className="module-subtitle">
            Immutable clinical event trail recording authentication, booking transactions, and triage operations.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={loadAudit}
          disabled={loading}
        >
          <RefreshCwIcon size={16} />
          <span>Refresh Events</span>
        </button>
      </div>

      <div className="control-bar-card">
        <div className="search-box">
          <SearchIcon size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search audit trail by user, action type, or detail…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-card">
        <div className="table-card-header">
          <h3 className="table-title">Last 50 Forensic Events</h3>
          <span className="text-xs text-muted">Audited by PostgreSQL Trigger &amp; Reference Monitor</span>
        </div>

        <div className="table-responsive">
          <table className="modern-table" aria-label="System Audit Trail">
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Principal User</th>
                <th scope="col">Action Type</th>
                <th scope="col">Event Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="table-empty-cell">
                    <div className="loading-state">
                      <span className="spinner-sm" />
                      <span>Loading audit stream…</span>
                    </div>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="table-empty-cell">
                    <div className="empty-state-content">
                      <ShieldIcon size={36} className="empty-icon" />
                      <h4>No audit events found</h4>
                      <p>No logged actions match your current search criteria.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr key={idx}>
                    <td>
                      <div className="datetime-cell">
                        <ClockIcon size={14} className="cell-icon" />
                        <span className="font-mono-tabular text-xs text-muted">{log.at}</span>
                      </div>
                    </td>
                    <td>
                      <span className="font-semibold">{log.username || 'Anonymous'}</span>
                    </td>
                    <td>
                      <span className={`badge-pill ${getActionBadgeClass(log.action)} font-mono`}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span className="font-mono text-xs text-secondary">{log.detail || '—'}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
