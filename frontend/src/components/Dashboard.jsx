import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  CalendarIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  StethoscopeIcon,
  BedIcon,
  ActivityIcon,
  UsersIcon,
  ClockIcon,
  ChevronRightIcon,
  PlusIcon,
} from './Icons';

export default function Dashboard({ user, setMessage, onNavigate }) {
  const [totals, setTotals] = useState({ booked: 0, cancelled: 0 });
  const [perDoctor, setPerDoctor] = useState([]);
  const [icuData, setIcuData] = useState({ beds_total: 0, beds_free: 0, stays: [] });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stats, icu, appts] = await Promise.all([
        api('/stats'),
        api('/icu').catch(() => ({ beds_total: 0, beds_free: 0, stays: [] })),
        api('/appointments').catch(() => []),
      ]);

      setTotals(stats.totals || { booked: 0, cancelled: 0 });
      setPerDoctor(stats.per_doctor || []);
      setIcuData(icu);
      setRecentAppointments((appts || []).slice(0, 5));
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalAppointments = Number(totals.booked || 0) + Number(totals.cancelled || 0);
  const cancelRate = totalAppointments > 0
    ? Math.round((Number(totals.cancelled) / totalAppointments) * 100)
    : 0;

  const occupiedBeds = icuData.beds_total > 0 ? Math.max(0, icuData.beds_total - icuData.beds_free) : 0;
  const icuOccupancyPct = icuData.beds_total > 0
    ? Math.round((occupiedBeds / icuData.beds_total) * 100)
    : 0;

  return (
    <div className="module-container">
      {/* ── Welcome & Actions Header ── */}
      <div className="module-header">
        <div>
          <div className="badge-subtle badge-admin inline-block mb-1">
            Clinical Operations Center
          </div>
          <h2 className="module-title">Hospital Operations Overview</h2>
          <p className="module-subtitle">
            Real-time telemetry across clinical scheduling, attending physicians, and intensive care occupancy.
          </p>
        </div>

        <div className="module-header-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate('appointments')}
          >
            <PlusIcon size={18} />
            <span>New Appointment</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onNavigate('icu')}
          >
            <BedIcon size={18} />
            <span>ICU Triage</span>
          </button>
        </div>
      </div>

      {/* ── Metric Stat Cards ── */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Active Booked Consultations</span>
            <div className="kpi-icon-pill icon-success">
              <CheckCircleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-success">{loading ? '—' : totals.booked}</div>
          <div className="kpi-trend">Confirmed in clinical schedule</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Cancellation Rate</span>
            <div className="kpi-icon-pill icon-danger">
              <AlertTriangleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-danger">
            {loading ? '—' : `${cancelRate}%`}
          </div>
          <div className="kpi-trend">
            {totals.cancelled} cancelled / {totalAppointments} total
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">ICU Bed Occupancy</span>
            <div className="kpi-icon-pill icon-primary">
              <BedIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-primary">
            {loading ? '—' : `${icuData.beds_free} Free`}
          </div>
          <div className="kpi-trend">
            {occupiedBeds} of {icuData.beds_total} beds in use ({icuOccupancyPct}%)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Active Medical Staff</span>
            <div className="kpi-icon-pill icon-neutral">
              <StethoscopeIcon size={18} />
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : perDoctor.length}</div>
          <div className="kpi-trend">Physicians taking appointments</div>
        </div>
      </div>

      {/* ── Two Column Insights ── */}
      <div className="dashboard-columns-grid mt-6">
        {/* Left Column: Doctor Workload */}
        <div className="table-card p-6">
          <div className="card-header-with-action">
            <div>
              <h3 className="section-title">Consultation Load by Physician</h3>
              <p className="text-xs text-muted">Distribution of booked slots across specialists</p>
            </div>
            <button
              type="button"
              className="btn-text-action"
              onClick={() => onNavigate('doctors')}
            >
              <span>View Roster</span>
              <ChevronRightIcon size={16} />
            </button>
          </div>

          <div className="doctor-workload-list mt-4">
            {loading ? (
              <p className="text-sm text-muted">Loading workloads…</p>
            ) : perDoctor.length === 0 ? (
              <p className="text-sm text-muted">No physician appointment data recorded.</p>
            ) : (
              perDoctor.map((d, idx) => {
                const max = Math.max(...perDoctor.map((item) => Number(item.booked || 0)), 1);
                const pct = Math.round((Number(d.booked || 0) / max) * 100);
                return (
                  <div key={idx} className="workload-item">
                    <div className="workload-info">
                      <span className="workload-doc-name">{d.doctor}</span>
                      <span className="workload-doc-count font-mono-tabular">
                        {d.booked} {d.booked === 1 ? 'slot' : 'slots'}
                      </span>
                    </div>
                    <div className="workload-bar-track">
                      <div className="workload-bar-fill" style={{ width: `${Math.max(pct, 6)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: ICU Status & Rapid Triage */}
        <div className="table-card p-6">
          <div className="card-header-with-action">
            <div>
              <h3 className="section-title">Intensive Care &amp; Emergency</h3>
              <p className="text-xs text-muted">Counting semaphore state &amp; queue</p>
            </div>
            <button
              type="button"
              className="btn-text-action"
              onClick={() => onNavigate('icu')}
            >
              <span>Manage ICU</span>
              <ChevronRightIcon size={16} />
            </button>
          </div>

          <div className="icu-quick-status mt-4">
            <div className="icu-stat-row">
              <div className="icu-stat-box">
                <span className="label-caption">Free Beds</span>
                <span className={`stat-num ${icuData.beds_free > 0 ? 'text-success' : 'text-danger'}`}>
                  {icuData.beds_free}
                </span>
              </div>
              <div className="icu-stat-box">
                <span className="label-caption">Occupied</span>
                <span className="stat-num">{occupiedBeds}</span>
              </div>
              <div className="icu-stat-box">
                <span className="label-caption">Waiting Queue</span>
                <span className="stat-num text-warning">
                  {icuData.stays.filter((s) => s.status === 'waiting').length}
                </span>
              </div>
            </div>

            <div className="icu-recent-admissions mt-4">
              <div className="label-caption mb-2">Current ICU Stays:</div>
              {icuData.stays.length === 0 ? (
                <p className="text-xs text-muted">No patients currently in ICU.</p>
              ) : (
                <div className="stays-mini-list">
                  {icuData.stays.slice(0, 4).map((stay, idx) => (
                    <div key={idx} className="stay-mini-item">
                      <div className="stay-mini-patient">
                        <span className="patient-dot" />
                        <span>{stay.patient}</span>
                      </div>
                      <div className="stay-mini-badges">
                        <span className={`badge-pill ${stay.priority === 'emergency' ? 'badge-emergency' : 'badge-normal'}`}>
                          {stay.priority}
                        </span>
                        <span className={`status-pill ${stay.status === 'admitted' ? 'status-booked' : 'status-waiting'}`}>
                          {stay.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Upcoming Appointments Snapshot ── */}
      <div className="table-card mt-6">
        <div className="card-header-with-action">
          <div>
            <h3 className="section-title">Latest Scheduled Consultations</h3>
            <p className="text-xs text-muted">Most recent entries in the appointment registry</p>
          </div>
          <button
            type="button"
            className="btn-text-action"
            onClick={() => onNavigate('appointments')}
          >
            <span>View All Appointments</span>
            <ChevronRightIcon size={16} />
          </button>
        </div>

        <div className="table-responsive mt-3">
          <table className="modern-table" aria-label="Recent Appointments">
            <thead>
              <tr>
                <th scope="col">Scheduled Time</th>
                <th scope="col">Patient</th>
                <th scope="col">Doctor</th>
                <th scope="col">Room</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentAppointments.length === 0 ? (
                <tr>
                  <td colSpan="5" className="table-empty-cell">
                    No appointments scheduled yet.
                  </td>
                </tr>
              ) : (
                recentAppointments.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="datetime-cell">
                        <ClockIcon size={14} className="cell-icon" />
                        <span className="font-mono-tabular">{row.start}</span>
                      </div>
                    </td>
                    <td className="font-medium">{row.patient}</td>
                    <td>{row.doctor}</td>
                    <td className="text-muted">{row.room || '—'}</td>
                    <td>
                      <span className={`status-pill ${row.status === 'booked' ? 'status-booked' : 'status-cancelled'}`}>
                        {row.status === 'booked' ? 'Booked' : 'Cancelled'}
                      </span>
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
