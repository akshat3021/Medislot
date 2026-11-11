import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import ConfirmModal from './ConfirmModal';
import {
  CalendarIcon,
  SearchIcon,
  FilterIcon,
  PlusIcon,
  ClockIcon,
  UserIcon,
  StethoscopeIcon,
  BuildingIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  XIcon,
} from './Icons';

export default function AppointmentsView({ user, setMessage, onBookSuccess }) {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'calendar'

  // Booking Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Cancellation Modal State
  const [cancelModalItem, setCancelModalItem] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const isStaff = ['admin', 'reception'].includes(user.role);
  const isDoctor = user.role === 'doctor';

  const loadAppointments = async () => {
    try {
      const data = await api('/appointments');
      setAppointments(data || []);
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchResources = async () => {
      try {
        const [docsData, roomsData] = await Promise.all([
          api('/doctors'),
          api('/rooms'),
        ]);
        setDoctors(docsData || []);
        setRooms(roomsData || []);
        if (docsData && docsData.length > 0) setDoctorId(docsData[0].id);

        if (isStaff) {
          const patientsData = await api('/patients');
          setPatients(patientsData || []);
          if (patientsData && patientsData.length > 0) setPatientId(patientsData[0].id);
        }
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      }
    };

    fetchResources();
    loadAppointments();
  }, [user.role, isStaff]);

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((app) => {
      // Status Filter
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      // Doctor Filter
      if (doctorFilter !== 'all' && app.doctor !== doctorFilter) return false;
      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesPatient = app.patient && app.patient.toLowerCase().includes(query);
        const matchesDoctor = app.doctor && app.doctor.toLowerCase().includes(query);
        const matchesRoom = app.room && app.room.toLowerCase().includes(query);
        const matchesTime = app.start && app.start.toLowerCase().includes(query);
        return matchesPatient || matchesDoctor || matchesRoom || matchesTime;
      }
      return true;
    });
  }, [appointments, statusFilter, doctorFilter, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const total = appointments.length;
    const booked = appointments.filter((a) => a.status === 'booked').length;
    const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
    return { total, booked, cancelled };
  }, [appointments]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!doctorId || !startTime) {
      setMessage({ text: 'Please select a doctor and appointment date/time.', isError: true });
      return;
    }

    setSubmitting(true);
    const payload = {
      doctor_id: Number(doctorId),
      room_id: roomId ? Number(roomId) : 0,
      start: startTime.replace('T', ' '),
    };
    if (isStaff && patientId) payload.patient_id = Number(patientId);

    try {
      await api('/appointments', 'POST', payload);
      setMessage({ text: 'Appointment successfully scheduled and confirmed.', isError: false });
      setIsModalOpen(false);
      setStartTime('');
      loadAppointments();
      if (onBookSuccess) onBookSuccess();
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaitlistFromModal = async () => {
    if (!doctorId || !startTime) {
      setMessage({ text: 'Please select a doctor and date/time before joining waitlist.', isError: true });
      return;
    }

    setSubmitting(true);
    const payload = {
      doctor_id: Number(doctorId),
      room_id: roomId ? Number(roomId) : 0,
      start: startTime.replace('T', ' '),
    };
    if (isStaff && patientId) payload.patient_id = Number(patientId);

    try {
      await api('/waitlist', 'POST', payload);
      setMessage({
        text: 'Patient successfully placed on priority waitlist. Will be allocated automatically upon cancellation.',
        isError: false,
      });
      setIsModalOpen(false);
      setStartTime('');
      loadAppointments();
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelModalItem) return;
    setCancelling(true);
    try {
      await api(`/appointments/${cancelModalItem.id}/cancel`, 'POST');
      setMessage({ text: `Appointment #${cancelModalItem.id} has been cancelled. Slot released.`, isError: false });
      setCancelModalItem(null);
      loadAppointments();
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setCancelling(false);
    }
  };

  // Helper for setting preset dates
  const setPresetTime = (offsetHours) => {
    const target = new Date(Date.now() + offsetHours * 3600 * 1000);
    // Round to nearest 30 mins
    target.setMinutes(target.getMinutes() >= 30 ? 30 : 0);
    target.setSeconds(0);
    const iso = new Date(target.getTime() - target.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setStartTime(iso);
  };

  return (
    <div className="module-container">
      {/* ── View Header ── */}
      <div className="module-header">
        <div>
          <h2 className="module-title">Appointment Management</h2>
          <p className="module-subtitle">
            Schedule consultations, monitor patient flow, and manage clinical allocations.
          </p>
        </div>
        <div className="module-header-actions">
          {!isDoctor && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setIsModalOpen(true)}
            >
              <PlusIcon size={18} />
              <span>Book Appointment</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Metrics Cards ── */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Scheduled</span>
            <div className="kpi-icon-pill icon-primary">
              <CalendarIcon size={18} />
            </div>
          </div>
          <div className="kpi-value">{loading ? '—' : metrics.total}</div>
          <div className="kpi-trend">All recorded slots</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Active Booked</span>
            <div className="kpi-icon-pill icon-success">
              <CheckCircleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-success">{loading ? '—' : metrics.booked}</div>
          <div className="kpi-trend">Confirmed consultations</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Cancelled Slots</span>
            <div className="kpi-icon-pill icon-danger">
              <AlertTriangleIcon size={18} />
            </div>
          </div>
          <div className="kpi-value text-danger">{loading ? '—' : metrics.cancelled}</div>
          <div className="kpi-trend">Vacated for waitlist</div>
        </div>
      </div>

      {/* ── Control Bar: Search, Filters & View Toggle ── */}
      <div className="control-bar-card">
        <div className="search-box">
          <SearchIcon size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by patient, doctor, room, or date…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <XIcon size={16} />
            </button>
          )}
        </div>

        <div className="filter-controls">
          <div className="select-wrapper">
            <FilterIcon size={16} className="select-icon" />
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by appointment status"
            >
              <option value="all">All Statuses</option>
              <option value="booked">Booked (Active)</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="select-wrapper">
            <StethoscopeIcon size={16} className="select-icon" />
            <select
              className="filter-select"
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              aria-label="Filter by doctor"
            >
              <option value="all">All Doctors</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="view-mode-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-mode-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              Table View
            </button>
            <button
              type="button"
              className={`view-mode-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
              title="Timeline/Calendar View"
            >
              Timeline View
            </button>
          </div>
        </div>
      </div>

      {/* ── Table View ── */}
      {viewMode === 'table' && (
        <div className="table-card">
          <div className="table-responsive">
            <table className="modern-table" aria-label="Appointments list">
              <thead>
                <tr>
                  <th scope="col">Date &amp; Time</th>
                  <th scope="col">Patient</th>
                  <th scope="col">Doctor</th>
                  <th scope="col">Room</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="table-empty-cell">
                      <div className="loading-state">
                        <span className="spinner-sm" />
                        <span>Loading appointments…</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-empty-cell">
                      <div className="empty-state-content">
                        <CalendarIcon size={36} className="empty-icon" />
                        <h4>No appointments found</h4>
                        <p>No records match your selected filters or search terms.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((row) => {
                    const isBooked = row.status === 'booked';
                    return (
                      <tr key={row.id}>
                        <td>
                          <div className="datetime-cell">
                            <ClockIcon size={16} className="cell-icon" />
                            <span className="font-mono-tabular">{row.start}</span>
                          </div>
                        </td>
                        <td>
                          <div className="patient-cell">
                            <div className="patient-avatar-chip">
                              {row.patient ? row.patient.charAt(0) : 'P'}
                            </div>
                            <span className="font-medium">{row.patient}</span>
                          </div>
                        </td>
                        <td>
                          <div className="doctor-cell">
                            <span className="doctor-name">{row.doctor}</span>
                          </div>
                        </td>
                        <td>
                          {row.room ? (
                            <span className="badge-room">
                              <BuildingIcon size={13} />
                              {row.room}
                            </span>
                          ) : (
                            <span className="text-muted text-sm">Unassigned</span>
                          )}
                        </td>
                        <td>
                          <span className={`status-pill ${isBooked ? 'status-booked' : 'status-cancelled'}`}>
                            {isBooked ? (
                              <>
                                <CheckCircleIcon size={13} />
                                <span>Booked</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangleIcon size={13} />
                                <span>Cancelled</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="text-right">
                          {isBooked && (
                            <button
                              type="button"
                              className="btn-danger-outline btn-xs"
                              onClick={() => setCancelModalItem(row)}
                            >
                              Cancel
                            </button>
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
      )}

      {/* ── Timeline / Calendar View ── */}
      {viewMode === 'calendar' && (
        <div className="calendar-timeline-container">
          {filteredAppointments.length === 0 ? (
            <div className="table-card p-6 text-center">
              <CalendarIcon size={40} className="empty-icon mx-auto" />
              <h4>No appointments to display in timeline</h4>
            </div>
          ) : (
            <div className="timeline-cards-grid">
              {filteredAppointments.map((row) => {
                const isBooked = row.status === 'booked';
                return (
                  <div key={row.id} className={`timeline-card ${isBooked ? 'card-booked' : 'card-cancelled'}`}>
                    <div className="timeline-card-header">
                      <div className="timeline-time">
                        <ClockIcon size={15} />
                        <span>{row.start}</span>
                      </div>
                      <span className={`status-pill ${isBooked ? 'status-booked' : 'status-cancelled'}`}>
                        {isBooked ? 'Booked' : 'Cancelled'}
                      </span>
                    </div>
                    <div className="timeline-card-body">
                      <div className="timeline-patient">
                        <span className="label-caption">Patient</span>
                        <strong>{row.patient}</strong>
                      </div>
                      <div className="timeline-doctor">
                        <span className="label-caption">Doctor</span>
                        <span>{row.doctor}</span>
                      </div>
                      <div className="timeline-room">
                        <span className="label-caption">Facility</span>
                        <span>{row.room || 'General Ward'}</span>
                      </div>
                    </div>
                    {isBooked && (
                      <div className="timeline-card-footer">
                        <button
                          type="button"
                          className="btn-danger-outline btn-xs w-full"
                          onClick={() => setCancelModalItem(row)}
                        >
                          Cancel Appointment
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Booking Modal / Drawer ── */}
      {isModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => {
          if (e.target === e.currentTarget && !submitting) setIsModalOpen(false);
        }}>
          <div className="modal-card modal-lg">
            <div className="modal-header">
              <div className="modal-title-group">
                <div className="modal-icon-badge primary">
                  <CalendarIcon size={22} />
                </div>
                <div>
                  <h3 className="modal-title">Schedule New Appointment</h3>
                  <p className="modal-subtitle">Reserve a clinical consultation slot with guaranteed concurrency.</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsModalOpen(false)}
                disabled={submitting}
                aria-label="Close dialog"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleBook}>
              <div className="modal-form-grid">
                {isStaff && (
                  <div className="form-group span-full">
                    <label htmlFor="modal-patient" className="field-label">
                      Select Patient
                    </label>
                    <div className="select-with-icon">
                      <UserIcon size={18} className="field-icon" />
                      <select
                        id="modal-patient"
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
                  <label htmlFor="modal-doctor" className="field-label">
                    Attending Physician
                  </label>
                  <div className="select-with-icon">
                    <StethoscopeIcon size={18} className="field-icon" />
                    <select
                      id="modal-doctor"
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
                  <label htmlFor="modal-room" className="field-label">
                    Consultation Room <span className="text-muted">(Optional)</span>
                  </label>
                  <div className="select-with-icon">
                    <BuildingIcon size={18} className="field-icon" />
                    <select
                      id="modal-room"
                      className="modern-input with-prefix"
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value)}
                    >
                      <option value="">No specific room required</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.kind})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group span-full">
                  <div className="label-row-with-action">
                    <label htmlFor="modal-start" className="field-label">
                      Appointment Date &amp; Time
                    </label>
                    <span className="text-xs text-muted">30-min clinical slot</span>
                  </div>
                  <div className="input-with-icon">
                    <ClockIcon size={18} className="input-prefix-icon" />
                    <input
                      id="modal-start"
                      type="datetime-local"
                      step="1800"
                      className="modern-input with-prefix"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="preset-times-row">
                    <span className="preset-label">Quick offsets:</span>
                    <button type="button" className="btn-preset" onClick={() => setPresetTime(2)}>
                      +2 hrs
                    </button>
                    <button type="button" className="btn-preset" onClick={() => setPresetTime(4)}>
                      +4 hrs
                    </button>
                    <button type="button" className="btn-preset" onClick={() => setPresetTime(24)}>
                      Tomorrow
                    </button>
                    <button type="button" className="btn-preset" onClick={() => setPresetTime(48)}>
                      In 2 days
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleWaitlistFromModal}
                  disabled={submitting}
                  title="If this slot is already booked, reserve your spot in line"
                >
                  Join Waitlist for Slot
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Confirming…' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Cancellation Confirmation Dialog ── */}
      <ConfirmModal
        isOpen={Boolean(cancelModalItem)}
        title="Cancel Appointment"
        message={
          cancelModalItem
            ? `Are you sure you want to cancel the appointment for ${cancelModalItem.patient} with ${cancelModalItem.doctor} scheduled at ${cancelModalItem.start}? This slot will be released and automatically offered to the next waitlisted patient.`
            : ''
        }
        confirmText="Yes, Cancel Appointment"
        cancelText="Keep Appointment"
        isDanger={true}
        isLoading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setCancelModalItem(null)}
      />
    </div>
  );
}
