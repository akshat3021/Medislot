import React from 'react';
import {
  SettingsIcon,
  ShieldIcon,
  ActivityIcon,
  CheckCircleIcon,
  BuildingIcon,
  UserIcon,
} from './Icons';

export default function SettingsView({ user }) {
  const permissions = [
    { module: 'View Appointments', admin: true, reception: true, doctor: true, patient: true },
    { module: 'Book Consultations', admin: true, reception: true, doctor: false, patient: true },
    { module: 'Cancel Appointments', admin: true, reception: true, doctor: false, patient: true },
    { module: 'Join Waitlist', admin: true, reception: true, doctor: false, patient: true },
    { module: 'Access Patient Directory', admin: true, reception: true, doctor: false, patient: false },
    { module: 'ICU Bed Triage & Stays', admin: true, reception: true, doctor: true, patient: false },
    { module: 'Clinical Stats & Reports', admin: true, reception: true, doctor: false, patient: false },
    { module: 'System Audit Logging', admin: true, reception: false, doctor: false, patient: false },
  ];

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">System Configuration &amp; Security</h2>
          <p className="module-subtitle">
            Underlying architecture, active session information, and access control matrix.
          </p>
        </div>
      </div>

      <div className="settings-grid">
        {/* User Session Info */}
        <div className="table-card p-6">
          <div className="form-card-title-row">
            <div className="modal-icon-badge primary">
              <UserIcon size={18} />
            </div>
            <div>
              <h3 className="section-title">Active Clinical Session</h3>
              <p className="text-xs text-muted">Currently authenticated principal</p>
            </div>
          </div>

          <div className="meta-list mt-4">
            <div className="meta-row">
              <span className="meta-label">Username</span>
              <span className="meta-val font-semibold">{user.username}</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Assigned Role</span>
              <span className="badge-subtle badge-admin">{user.role}</span>
            </div>
            {user.doctor_id > 0 && (
              <div className="meta-row">
                <span className="meta-label">Doctor Link</span>
                <span className="meta-val font-mono">ID #{user.doctor_id}</span>
              </div>
            )}
            {user.patient_id > 0 && (
              <div className="meta-row">
                <span className="meta-label">Patient Link</span>
                <span className="meta-val font-mono">ID #{user.patient_id}</span>
              </div>
            )}
            <div className="meta-row">
              <span className="meta-label">Session Token</span>
              <span className="meta-val font-mono text-xs text-muted">Active (Bearer Auth)</span>
            </div>
          </div>
        </div>

        {/* Engine Diagnostics */}
        <div className="table-card p-6">
          <div className="form-card-title-row">
            <div className="modal-icon-badge primary">
              <ActivityIcon size={18} />
            </div>
            <div>
              <h3 className="section-title">Medislot Engine Architecture</h3>
              <p className="text-xs text-muted">C++ multithreaded backend specifications</p>
            </div>
          </div>

          <div className="meta-list mt-4">
            <div className="meta-row">
              <span className="meta-label">Backend Core</span>
              <span className="meta-val">C++20 (cpp-httplib ThreadPool)</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Database Engine</span>
              <span className="meta-val">PostgreSQL 14+ with pgcrypto</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Concurrency Control</span>
              <span className="meta-val">Partial Unique Indexes + Semaphore</span>
            </div>
            <div className="meta-row">
              <span className="meta-label">Frontend Framework</span>
              <span className="meta-val">React 18 &bull; Vite 5 &bull; Vanilla Design System</span>
            </div>
          </div>
        </div>
      </div>

      {/* Access Control Matrix Table */}
      <div className="table-card mt-6">
        <div className="table-card-header">
          <h3 className="table-title">Access Control Matrix (Role Privileges)</h3>
          <span className="text-xs text-muted">Enforced at API gateway by Reference Monitor</span>
        </div>

        <div className="table-responsive">
          <table className="modern-table" aria-label="Role Permissions">
            <thead>
              <tr>
                <th scope="col">Capability / Module</th>
                <th scope="col" className="text-center">Admin</th>
                <th scope="col" className="text-center">Reception</th>
                <th scope="col" className="text-center">Doctor</th>
                <th scope="col" className="text-center">Patient</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((p, idx) => (
                <tr key={idx}>
                  <td className="font-medium">{p.module}</td>
                  <td className="text-center">
                    {p.admin ? (
                      <span className="text-success"><CheckCircleIcon size={16} /></span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="text-center">
                    {p.reception ? (
                      <span className="text-success"><CheckCircleIcon size={16} /></span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="text-center">
                    {p.doctor ? (
                      <span className="text-success"><CheckCircleIcon size={16} /></span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="text-center">
                    {p.patient ? (
                      <span className="text-success"><CheckCircleIcon size={16} /></span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
