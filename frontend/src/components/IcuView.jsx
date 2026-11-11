import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';
import ConfirmModal from './ConfirmModal';
import {
  BedIcon,
  ActivityIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  PlusIcon,
  UserIcon,
  ShieldIcon,
  ClockIcon,
} from './Icons';

export default function IcuView({ user, setMessage }) {
  const [bedsFree, setBedsFree] = useState(0);
  const [bedsTotal, setBedsTotal] = useState(0);
  const [stays, setStays] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [priority, setPriority] = useState('normal');
  const [submitting, setSubmitting] = useState(false);

  // Discharge modal state
  const [dischargePatient, setDischargePatient] = useState(null);
  const [discharging, setDischarging] = useState(false);

  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);

  const loadIcu = async () => {
    if (isFetchingRef.current) return;
    if (document.visibilityState === 'hidden') return;

    isFetchingRef.current = true;
    try {
      const data = await api('/icu');
      if (!isMountedRef.current) return;
      setBedsFree(data.beds_free ?? 0);
      setBedsTotal(data.beds_total ?? 0);
      setStays(data.stays || []);
    } catch (err) {
      if (isMountedRef.current) setMessage({ text: err.message, isError: true });
    } finally {
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    loadIcu();

    const interval = setInterval(loadIcu, 4000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') loadIcu();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const loadPatients = async () => {
      try {
        const pList = await api('/patients');
        if (!isMountedRef.current) return;
        setPatients(pList || []);
        if (pList && pList.length > 0) setPatientId(pList[0].id);
      } catch {
        // Patient role may not list all patients
      }
    };
    loadPatients();

    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleRequestBed = async (e) => {
    e.preventDefault();
    if (!patientId) {
      setMessage({ text: 'Please select a patient to triage.', isError: true });
      return;
    }
    setSubmitting(true);
    try {
      await api('/icu/request', 'POST', {
        patient_id: Number(patientId),
        priority,
      });
      setMessage({
        text: 'ICU admission request submitted. Priority semaphore scheduler assigns available beds automatically.',
        isError: false,
      });
      setTimeout(loadIcu, 400);
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDischarge = async () => {
    if (!dischargePatient) return;
    setDischarging(true);
    try {
      await api('/icu/discharge', 'POST', { patient_id: Number(dischargePatient.patient_id) });
      setMessage({
        text: `Patient ${dischargePatient.patient} discharged from ICU. Bed semaphore decremented and next queue patient admitted.`,
        isError: false,
      });
      setDischargePatient(null);
      loadIcu();
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setDischarging(false);
    }
  };

  const occupiedBeds = bedsTotal > 0 ? Math.max(0, bedsTotal - bedsFree) : 0;
  const occupancyPct = bedsTotal > 0 ? Math.min(100, Math.round((occupiedBeds / bedsTotal) * 100)) : 0;

  const admittedPatients = stays.filter((s) => s.status === 'admitted');
  const waitingPatients = stays.filter((s) => s.status === 'waiting');

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">ICU Bed Management &amp; Triage</h2>
          <p className="module-subtitle">
            Critical care resource monitoring powered by counting semaphores and priority queue triage.
          </p>
        </div>
      </div>

      {/* ── Capacity & Status Grid ── */}
      <div className="icu-overview-grid">
        <div className="icu-capacity-card-modern">
          <div className="capacity-card-top">
            <div>
              <span className="capacity-label">Current ICU Capacity</span>
              <div className="capacity-count-huge">
                <span className={bedsFree > 0 ? 'text-success' : 'text-danger'}>
                  {bedsFree}
                </span>
                <span className="capacity-total"> / {bedsTotal} Beds Available</span>
              </div>
            </div>
            <div className={`status-pill ${bedsFree > 0 ? 'status-booked' : 'status-cancelled'}`}>
              <ActivityIcon size={14} />
              <span>{occupancyPct}% Occupied</span>
            </div>
          </div>

          <div className="capacity-progress-track">
            <div
              className={`capacity-progress-bar ${
                occupancyPct > 80 ? 'danger' : occupancyPct > 50 ? 'warning' : 'success'
              }`}
              style={{ width: `${occupancyPct}%` }}
              role="progressbar"
              aria-valuenow={occupancyPct}
              aria-valuemin="0"
              aria-valuemax="100"
            />
          </div>

          <div className="capacity-legend">
            <div className="legend-item">
              <span className="dot dot-success" />
              <span>{bedsFree} Free Beds</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-danger" />
              <span>{occupiedBeds} Admitted Patients</span>
            </div>
            <div className="legend-item">
              <span className="dot dot-warning" />
              <span>{waitingPatients.length} in Waiting Queue</span>
            </div>
          </div>
        </div>

        {/* ── Bed Bays Visual Representation ── */}
        <div className="bed-bays-card">
          <div className="bed-bays-header">
            <h4>Physical Bed Bays</h4>
            <span className="text-xs text-muted">Auto-allocated</span>
          </div>
          <div className="bed-bays-grid">
            {Array.from({ length: bedsTotal || 3 }).map((_, idx) => {
              const stay = admittedPatients[idx];
              const isOccupied = Boolean(stay);
              return (
                <div key={idx} className={`bed-bay-item ${isOccupied ? 'occupied' : 'available'}`}>
                  <div className="bed-bay-icon">
                    <BedIcon size={24} />
                  </div>
                  <div className="bed-bay-info">
                    <span className="bed-bay-title">Bay #{idx + 1}</span>
                    {isOccupied ? (
                      <>
                        <strong className="bed-bay-patient">{stay.patient}</strong>
                        <span className={`badge-pill ${stay.priority === 'emergency' ? 'badge-emergency' : 'badge-normal'}`}>
                          {stay.priority}
                        </span>
                      </>
                    ) : (
                      <span className="bed-bay-free-tag">Ready for admission</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Bed Request Form ── */}
      <div className="table-card p-6 mt-6">
        <div className="form-card-title-row">
          <div className="modal-icon-badge primary">
            <PlusIcon size={18} />
          </div>
          <div>
            <h3 className="section-title">Emergency Bed Admission Request</h3>
            <p className="text-sm text-muted">
              Submit patient into the ICU triage pipeline. Emergency priority takes precedence over normal triage.
            </p>
          </div>
        </div>

        <form onSubmit={handleRequestBed} className="icu-request-form mt-4">
          <div className="form-grid-3">
            <div className="form-group">
              <label htmlFor="icu-patient" className="field-label">
                Patient to Admit
              </label>
              <div className="select-with-icon">
                <UserIcon size={18} className="field-icon" />
                <select
                  id="icu-patient"
                  className="modern-input with-prefix"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                >
                  {patients.length === 0 ? (
                    <option value="">Loading patient registry…</option>
                  ) : (
                    patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (PAT-{p.id})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="icu-priority" className="field-label">
                Triage Priority Level
              </label>
              <div className="select-with-icon">
                <ShieldIcon size={18} className="field-icon" />
                <select
                  id="icu-priority"
                  className="modern-input with-prefix"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="normal">Normal — Standard Priority</option>
                  <option value="emergency">Emergency — Critical High Priority</option>
                </select>
              </div>
            </div>

            <div className="form-group flex-end">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={submitting || patients.length === 0}
              >
                {submitting ? 'Submitting Triage…' : 'Request ICU Allocation'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── Active Allocations & Triage Queue Table ── */}
      <div className="table-card mt-6">
        <div className="table-card-header">
          <div>
            <h3 className="table-title">Active Admissions &amp; Priority Queue</h3>
            <p className="text-xs text-muted">Real-time status of critical care stays and waiting queue</p>
          </div>
          <button
            type="button"
            className="btn-secondary btn-xs"
            onClick={loadIcu}
            title="Refresh bed status"
          >
            <ClockIcon size={13} />
            <span>Live Polling (4s)</span>
          </button>
        </div>

        <div className="table-responsive">
          <table className="modern-table" aria-label="ICU Admissions">
            <thead>
              <tr>
                <th scope="col">Patient</th>
                <th scope="col">Triage Level</th>
                <th scope="col">Clinical Status</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stays.length === 0 ? (
                <tr>
                  <td colSpan="4" className="table-empty-cell">
                    <div className="empty-state-content">
                      <BedIcon size={36} className="empty-icon" />
                      <h4>No patients in ICU or triage queue</h4>
                      <p>All ICU bed units are currently free and operational.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                stays.map((row, idx) => {
                  const isEmergency = row.priority === 'emergency';
                  const isAdmitted = row.status === 'admitted';
                  return (
                    <tr key={row.patient_id || idx} className={isEmergency ? 'row-emergency-highlight' : ''}>
                      <td>
                        <div className="patient-cell">
                          <div className={`patient-avatar-chip ${isEmergency ? 'avatar-emergency' : ''}`}>
                            {row.patient ? row.patient.charAt(0) : 'P'}
                          </div>
                          <div>
                            <span className="font-semibold">{row.patient}</span>
                            <div className="text-xs text-muted">ID: #PAT-{row.patient_id}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`priority-pill ${isEmergency ? 'priority-emergency' : 'priority-normal'}`}>
                          {isEmergency && <AlertTriangleIcon size={13} />}
                          <span>{isEmergency ? 'Emergency (High)' : 'Normal Priority'}</span>
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill ${isAdmitted ? 'status-booked' : 'status-waiting'}`}>
                          {isAdmitted ? (
                            <>
                              <CheckCircleIcon size={13} />
                              <span>Admitted in Bed</span>
                            </>
                          ) : (
                            <>
                              <ClockIcon size={13} />
                              <span>Waiting for Next Bed</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="text-right">
                        {isAdmitted ? (
                          <button
                            type="button"
                            className="btn-danger-outline btn-xs"
                            onClick={() => setDischargePatient(row)}
                          >
                            Discharge
                          </button>
                        ) : (
                          <span className="text-xs text-muted">In Triage Queue</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Discharge Confirmation Modal ── */}
      <ConfirmModal
        isOpen={Boolean(dischargePatient)}
        title="Discharge ICU Patient"
        message={
          dischargePatient
            ? `Confirm discharge for patient ${dischargePatient.patient}? This will release the bed in the counting semaphore and automatically admit the highest-priority patient waiting in queue.`
            : ''
        }
        confirmText="Confirm Discharge"
        cancelText="Cancel"
        isDanger={true}
        isLoading={discharging}
        onConfirm={confirmDischarge}
        onCancel={() => setDischargePatient(null)}
      />
    </div>
  );
}
