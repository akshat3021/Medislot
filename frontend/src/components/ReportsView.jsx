import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  BarChartIcon,
  CalendarIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ClockIcon,
  StethoscopeIcon,
  ActivityIcon,
} from './Icons';

export default function ReportsView({ setMessage }) {
  const [stats, setStats] = useState({ totals: { booked: 0, cancelled: 0 }, per_doctor: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api('/stats');
        setStats(data || { totals: { booked: 0, cancelled: 0 }, per_doctor: [] });
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const total = Number(stats.totals.booked || 0) + Number(stats.totals.cancelled || 0);
  const cancelRate = total > 0 ? Math.round((Number(stats.totals.cancelled) / total) * 100) : 0;
  const bookedRate = total > 0 ? 100 - cancelRate : 0;

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">Clinical Reports &amp; Analytics</h2>
          <p className="module-subtitle">
            Auditing appointment volume metrics, cancellation tendencies, and physician capacity utilization.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Booking Volume</span>
            <div className="kpi-icon-pill icon-primary">
              <CalendarIcon size={18} />
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : total}</div>
          <div className="kpi-trend">All-time processed slots</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Consultation Completion</span>
            <div className="kpi-icon-pill icon-success">
              <CheckCircleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-success">{loading ? '—' : `${bookedRate}%`}</div>
          <div className="kpi-trend">{stats.totals.booked} confirmed consultations</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Patient Attrition / Cancel</span>
            <div className="kpi-icon-pill icon-danger">
              <AlertTriangleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-danger">{loading ? '—' : `${cancelRate}%`}</div>
          <div className="kpi-trend">{stats.totals.cancelled} cancelled appointments</div>
        </div>
      </div>

      {/* ── Visual Bar Breakdown ── */}
      <div className="table-card p-6 mt-6">
        <h3 className="section-title">Appointment Fulfillment Ratio</h3>
        <p className="text-sm text-muted">Comparison between active booked consultations and cancelled slots</p>

        <div className="ratio-bar-track mt-4">
          <div
            className="ratio-fill-booked"
            style={{ width: `${bookedRate}%` }}
            title={`Booked: ${bookedRate}%`}
          />
          <div
            className="ratio-fill-cancelled"
            style={{ width: `${cancelRate}%` }}
            title={`Cancelled: ${cancelRate}%`}
          />
        </div>

        <div className="ratio-legend mt-3">
          <div className="legend-item">
            <span className="dot dot-success" />
            <span>Booked ({stats.totals.booked} slots &bull; {bookedRate}%)</span>
          </div>
          <div className="legend-item">
            <span className="dot dot-danger" />
            <span>Cancelled ({stats.totals.cancelled} slots &bull; {cancelRate}%)</span>
          </div>
        </div>
      </div>

      {/* ── Per-Doctor Table ── */}
      <div className="table-card mt-6">
        <div className="table-card-header">
          <h3 className="table-title">Physician Appointment Distribution</h3>
          <span className="text-xs text-muted">Aggregated across clinical specialties</span>
        </div>

        <div className="table-responsive">
          <table className="modern-table" aria-label="Physician Appointment Breakdown">
            <thead>
              <tr>
                <th scope="col">Attending Physician</th>
                <th scope="col">Confirmed Bookings</th>
                <th scope="col">Workload Share</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.per_doctor.length === 0 ? (
                <tr>
                  <td colSpan="4" className="table-empty-cell">
                    {loading ? 'Compiling report…' : 'No doctor records available.'}
                  </td>
                </tr>
              ) : (
                stats.per_doctor.map((d, idx) => {
                  const share = total > 0 ? Math.round((Number(d.booked) / total) * 100) : 0;
                  return (
                    <tr key={idx}>
                      <td>
                        <div className="doctor-cell">
                          <div className="patient-avatar-chip">
                            <StethoscopeIcon size={14} />
                          </div>
                          <span className="font-semibold">{d.doctor}</span>
                        </div>
                      </td>
                      <td className="font-mono-tabular font-medium">{d.booked}</td>
                      <td>
                        <div className="share-cell">
                          <div className="share-bar-track">
                            <div className="share-bar-fill" style={{ width: `${share}%` }} />
                          </div>
                          <span className="font-mono-tabular text-xs text-muted">{share}%</span>
                        </div>
                      </td>
                      <td>
                        <span className="status-pill status-booked">Active Roster</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
