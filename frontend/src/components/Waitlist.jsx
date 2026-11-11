import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  ClockIcon,
  StethoscopeIcon,
  UserIcon,
  ShieldIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  PlusIcon,
  ActivityIcon,
} from './Icons';

export default function Waitlist({ user, setMessage }) {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [priority, setPriority] = useState('normal');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const isStaff = ['admin', 'reception'].includes(user.role);

  useEffect(() => {
    const load = async () => {
      try {
        const [docs] = await Promise.all([api('/doctors')]);
        setDoctors(docs || []);
        if (docs && docs.length > 0) setDoctorId(docs[0].id);

        if (isStaff) {
          const patList = await api('/patients');
          setPatients(patList || []);
          if (patList && patList.length > 0) setPatientId(patList[0].id);
        }
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isStaff]);

  const handleJoinWaitlist = async (e) => {
    e.preventDefault();
    if (!doctorId || !startTime) {
      setMessage({ text: 'Please specify the doctor and requested slot date/time.', isError: true });
      return;
    }

    setSubmitting(true);
    const payload = {
      doctor_id: Number(doctorId),
      start: startTime.replace('T', ' '),
      priority,
    };
    if (isStaff && patientId) payload.patient_id = Number(patientId);

    try {
      await api('/waitlist', 'POST', payload);
      setMessage({
        text: 'Patient successfully placed on priority waitlist. Scheduler automatically promotes to booked upon cancellation.',
        isError: false,
      });
      setStartTime('');
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const setPresetTime = (offsetHours) => {
    const target = new Date(Date.now() + offsetHours * 3600 * 1000);
    target.setMinutes(target.getMinutes() >= 30 ? 30 : 0);
    target.setSeconds(0);
    const iso = new Date(target.getTime() - target.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setStartTime(iso);
  };

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">Patient Waitlist &amp; Priority Triage</h2>
          <p className="module-subtitle">
            Automated priority queuing engine for fully booked doctor consultation slots.
          </p>
        </div>
      </div>

      {/* ── Explanation Banner ── */}
      <div className="info-banner-card">
        <div className="banner-icon">
          <ActivityIcon size={24} />
        </div>
        <div className="banner-content">
          <h4>How the Medislot Concurrency Scheduler Works</h4>
          <p>
            When a patient cancels an existing consultation, the background C++ scheduler thread detects the freed slot and immediately assigns it to the highest-priority patient waiting in the queue. Emergency triage requests are prioritized ahead of standard appointments.
          </p>
        </div>
      </div>

      {/* ── Request Form ── */}
      <div className="table-card p-6 mt-6">
        <div className="form-card-title-row">
          <div className="modal-icon-badge primary">
            <PlusIcon size={18} />
          </div>
          <div>
            <h3 className="section-title">Queue a Patient on Waitlist</h3>
            <p className="text-sm text-muted">
              Select the targeted doctor and slot. If the slot is currently taken, the patient joins the waitlist.
            </p>
          </div>
        </div>

        <form onSubmit={handleJoinWaitlist} className="mt-4">
          <div className="modal-form-grid">
            {isStaff && (
              <div className="form-group span-full">
                <label htmlFor="wl-patient" className="field-label">
                  Patient
                </label>
                <div className="select-with-icon">
                  <UserIcon size={18} className="field-icon" />
                  <select
                    id="wl-patient"
                    className="modern-input with-prefix"
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    required
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.phone ? `(${p.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="wl-doctor" className="field-label">
                Attending Physician
              </label>
              <div className="select-with-icon">
                <StethoscopeIcon size={18} className="field-icon" />
                <select
                  id="wl-doctor"
                  className="modern-input with-prefix"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.specialty}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="wl-priority" className="field-label">
                Priority Tier
              </label>
              <div className="select-with-icon">
                <ShieldIcon size={18} className="field-icon" />
                <select
                  id="wl-priority"
                  className="modern-input with-prefix"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="normal">Normal Priority</option>
                  {isStaff && <option value="emergency">Emergency (High Triage)</option>}
                </select>
              </div>
            </div>

            <div className="form-group span-full">
              <div className="label-row-with-action">
                <label htmlFor="wl-start" className="field-label">
                  Desired Consultation Slot
                </label>
                <span className="text-xs text-muted">Exact 30-min window</span>
              </div>
              <div className="input-with-icon">
                <ClockIcon size={18} className="input-prefix-icon" />
                <input
                  id="wl-start"
                  type="datetime-local"
                  step="1800"
                  className="modern-input with-prefix"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="preset-times-row">
                <span className="preset-label">Quick select:</span>
                <button type="button" className="btn-preset" onClick={() => setPresetTime(2)}>
                  +2 hrs
                </button>
                <button type="button" className="btn-preset" onClick={() => setPresetTime(4)}>
                  +4 hrs
                </button>
                <button type="button" className="btn-preset" onClick={() => setPresetTime(24)}>
                  Tomorrow
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 flex-end">
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Registering on Waitlist…' : 'Join Priority Waitlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
