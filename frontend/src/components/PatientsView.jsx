import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  UsersIcon,
  SearchIcon,
  PhoneIcon,
  CalendarIcon,
  PlusIcon,
  UserCheckIcon,
} from './Icons';

export default function PatientsView({ user, setMessage, onBookForPatient }) {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [patData, appData] = await Promise.all([
          api('/patients'),
          api('/appointments'),
        ]);
        setPatients(patData || []);
        setAppointments(appData || []);
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const patientStats = React.useMemo(() => {
    const map = {};
    for (const a of appointments) {
      if (!map[a.patient]) {
        map[a.patient] = { total: 0, active: 0, lastVisit: a.start };
      }
      map[a.patient].total += 1;
      if (a.status === 'booked') {
        map[a.patient].active += 1;
      }
    }
    return map;
  }, [appointments]);

  const filtered = patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.phone && p.phone.toLowerCase().includes(q))
    );
  });

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">Patient Directory</h2>
          <p className="module-subtitle">
            Manage patient medical intake, contact information, and consultation history.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Registered Patients</span>
            <div className="kpi-icon-pill icon-primary">
              <UsersIcon size={18} />
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : patients.length}</div>
          <div className="kpi-trend">Active medical records</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Scheduled Patients</span>
            <div className="kpi-icon-pill icon-success">
              <UserCheckIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-success">
            {loading ? '—' : Object.values(patientStats).filter((s) => s.active > 0).length}
          </div>
          <div className="kpi-trend">With active bookings</div>
        </div>
      </div>

      <div className="control-bar-card">
        <div className="search-box">
          <SearchIcon size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search patients by name or phone number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <table className="modern-table" aria-label="Patients Directory">
            <thead>
              <tr>
                <th scope="col">Patient Name</th>
                <th scope="col">Contact Phone</th>
                <th scope="col">Active Consultations</th>
                <th scope="col">Total Visits</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="table-empty-cell">
                    <div className="loading-state">
                      <span className="spinner-sm" />
                      <span>Loading patient records…</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table-empty-cell">
                    <div className="empty-state-content">
                      <UsersIcon size={36} className="empty-icon" />
                      <h4>No patients found</h4>
                      <p>Try adjusting your search query.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const stat = patientStats[p.name] || { total: 0, active: 0 };
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="patient-cell">
                          <div className="patient-avatar-chip">
                            {p.name ? p.name.charAt(0) : 'P'}
                          </div>
                          <div>
                            <div className="font-semibold">{p.name}</div>
                            <span className="text-xs text-muted">ID: #PAT-{p.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="phone-cell">
                          <PhoneIcon size={14} className="cell-icon" />
                          <span className="font-mono-tabular">{p.phone || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge-pill ${stat.active > 0 ? 'badge-booked' : 'badge-neutral'}`}>
                          {stat.active} Active
                        </span>
                      </td>
                      <td>
                        <span className="font-mono-tabular">{stat.total}</span>
                      </td>
                      <td>
                        <span className="status-pill status-booked">
                          Active Account
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn-secondary btn-xs"
                          onClick={() => {
                            if (onBookForPatient) onBookForPatient(p.id);
                          }}
                        >
                          <CalendarIcon size={13} />
                          <span>Book</span>
                        </button>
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
