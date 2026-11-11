import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import ConfirmModal from './ConfirmModal';
import {
  CalendarIcon,
  ClockIcon,
  StethoscopeIcon,
  BuildingIcon,
  UserIcon,
  PlusIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  ActivityIcon,
  PhoneIcon,
  ShieldIcon,
  XIcon,
} from './Icons';

export default function PatientPortal({ user, setMessage }) {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active Tab within Patient Portal
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'book' | 'history' | 'waitlist' | 'profile'

  // Booking Modal / Form State
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [doctorId, setDoctorId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Cancellation Modal State
  const [cancelModalItem, setCancelModalItem] = useState(null);
  const [cancelling, setCancelling] = useState(false);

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
    const loadResources = async () => {
      try {
        const [docs, rms] = await Promise.all([
          api('/doctors'),
          api('/rooms'),
        ]);
        setDoctors(docs || []);
        setRooms(rms || []);
        if (docs && docs.length > 0) setDoctorId(docs[0].id);
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      }
    };

    loadResources();
    loadAppointments();
  }, []);

  const upcomingAppointments = useMemo(() => {
    return appointments.filter((a) => a.status === 'booked');
  }, [appointments]);

  const historyAppointments = useMemo(() => {
    return appointments.filter((a) => a.status === 'cancelled');
  }, [appointments]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!doctorId || !startTime) {
      setMessage({ text: 'Please select a physician and consultation date/time.', isError: true });
      return;
    }

    setSubmitting(true);
    const payload = {
      doctor_id: Number(doctorId),
      room_id: roomId ? Number(roomId) : 0,
      start: startTime.replace('T', ' '),
    };

    try {
      await api('/appointments', 'POST', payload);
      setMessage({ text: 'Your consultation has been successfully booked!', isError: false });
      setIsBookModalOpen(false);
      setStartTime('');
      loadAppointments();
      setActiveTab('upcoming');
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!doctorId || !startTime) {
      setMessage({ text: 'Please select a doctor and appointment date/time before joining waitlist.', isError: true });
      return;
    }

    setSubmitting(true);
    const payload = {
      doctor_id: Number(doctorId),
      start: startTime.replace('T', ' '),
      priority: 'normal',
    };

    try {
      await api('/waitlist', 'POST', payload);
      setMessage({
        text: 'You have been registered on the priority waitlist! You will be automatically confirmed if this slot opens.',
        isError: false,
      });
      setIsBookModalOpen(false);
      setStartTime('');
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
      setMessage({ text: 'Appointment cancelled successfully.', isError: false });
      setCancelModalItem(null);
      loadAppointments();
    } catch (err) {
      setMessage({ text: err.message, isError: true });
    } finally {
      setCancelling(false);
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
    <div className="patient-portal-layout">
      {/* ── Welcome Banner ── */}
      <div className="patient-welcome-card">
        <div className="welcome-avatar-block">
          <div className="patient-huge-avatar">
            <UserIcon size={32} />
          </div>
          <div>
            <span className="badge-subtle badge-patient">Patient Portal</span>
            <h1 className="patient-welcome-title">Welcome back, {user.username}!</h1>
            <p className="patient-welcome-sub">
              Access your medical appointments, request consultations with specialists, and track waitlist status.
            </p>
          </div>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsBookModalOpen(true)}
          >
            <PlusIcon size={18} />
            <span>Schedule Consultation</span>
          </button>
        </div>
      </div>

      {/* ── Portal Navigation Pills ── */}
      <div className="portal-nav-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upcoming'}
          className={`portal-nav-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          <CalendarIcon size={16} />
          <span>Upcoming Appointments ({upcomingAppointments.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'book'}
          className={`portal-nav-btn ${activeTab === 'book' ? 'active' : ''}`}
          onClick={() => setActiveTab('book')}
        >
          <PlusIcon size={16} />
          <span>Book Appointment</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`portal-nav-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <ClockIcon size={16} />
          <span>Appointment History</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'waitlist'}
          className={`portal-nav-btn ${activeTab === 'waitlist' ? 'active' : ''}`}
          onClick={() => setActiveTab('waitlist')}
        >
          <ActivityIcon size={16} />
          <span>Waitlist Info</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`portal-nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <UserIcon size={16} />
          <span>Patient Profile</span>
        </button>
      </div>

      {/* ── Tab 1: Upcoming Appointments ── */}
      {activeTab === 'upcoming' && (
        <div className="tab-pane">
          <div className="section-title-row">
            <h3>Your Confirmed Appointments</h3>
            <span className="text-sm text-muted">Active bookings for upcoming dates</span>
          </div>

          {loading ? (
            <div className="table-card p-6 text-center">Loading appointments…</div>
          ) : upcomingAppointments.length === 0 ? (
            <div className="table-card p-8 text-center">
              <CalendarIcon size={44} className="empty-icon mx-auto mb-3" />
              <h3>No Upcoming Appointments</h3>
              <p className="text-muted max-w-md mx-auto mb-4">
                You do not have any consultations currently scheduled. Need to see a doctor? Book a slot with our clinical team.
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsBookModalOpen(true)}
              >
                <PlusIcon size={16} />
                <span>Book a Consultation Now</span>
              </button>
            </div>
          ) : (
            <div className="patient-cards-grid mt-4">
              {upcomingAppointments.map((app) => (
                <div key={app.id} className="patient-appointment-card">
                  <div className="app-card-header">
                    <div className="app-time-badge">
                      <ClockIcon size={15} />
                      <span className="font-mono-tabular">{app.start}</span>
                    </div>
                    <span className="status-pill status-booked">
                      <CheckCircleIcon size={13} />
                      <span>Confirmed</span>
                    </span>
                  </div>

                  <div className="app-card-body">
                    <div className="app-physician-row">
                      <div className="doc-icon-chip">
                        <StethoscopeIcon size={20} />
                      </div>
                      <div>
                        <h4 className="app-doc-name">{app.doctor}</h4>
                        <span className="text-xs text-muted">Attending Specialist</span>
                      </div>
                    </div>

                    <div className="app-details-grid">
                      <div className="detail-box">
                        <span className="detail-label">Facility Room</span>
                        <span className="detail-val">{app.room || 'General OPD'}</span>
                      </div>
                      <div className="detail-box">
                        <span className="detail-label">Slot Reference</span>
                        <span className="detail-val font-mono">#APT-{app.id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="app-card-footer">
                    <button
                      type="button"
                      className="btn-danger-outline btn-xs w-full"
                      onClick={() => setCancelModalItem(app)}
                    >
                      Cancel Consultation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Tab 2: Book Appointment ── */}
      {activeTab === 'book' && (
        <div className="tab-pane">
          <div className="table-card p-6 max-w-2xl mx-auto">
            <div className="form-card-title-row">
              <div className="modal-icon-badge primary">
                <CalendarIcon size={20} />
              </div>
              <div>
                <h3 className="section-title">Schedule a Medical Consultation</h3>
                <p className="text-xs text-muted">
                  Choose a doctor and preferred time. Concurrency locks ensure no double-booking.
                </p>
              </div>
            </div>

            <form onSubmit={handleBook} className="mt-6">
              <div className="form-group">
                <label htmlFor="portal-doc" className="field-label">
                  Select Physician / Specialty
                </label>
                <div className="select-with-icon">
                  <StethoscopeIcon size={18} className="field-icon" />
                  <select
                    id="portal-doc"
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
                <label htmlFor="portal-room" className="field-label">
                  Consultation Room <span className="text-muted">(Optional)</span>
                </label>
                <div className="select-with-icon">
                  <BuildingIcon size={18} className="field-icon" />
                  <select
                    id="portal-room"
                    className="modern-input with-prefix"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                  >
                    <option value="">Standard Consultation Room</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.kind})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <div className="label-row-with-action">
                  <label htmlFor="portal-time" className="field-label">
                    Date &amp; Time
                  </label>
                  <span className="text-xs text-muted">30-minute consultation</span>
                </div>
                <div className="input-with-icon">
                  <ClockIcon size={18} className="input-prefix-icon" />
                  <input
                    id="portal-time"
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
                  <button type="button" className="btn-preset" onClick={() => setPresetTime(24)}>
                    Tomorrow
                  </button>
                  <button type="button" className="btn-preset" onClick={() => setPresetTime(48)}>
                    In 2 days
                  </button>
                </div>
              </div>

              <div className="form-actions mt-6">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Booking…' : 'Confirm Appointment'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleJoinWaitlist}
                  disabled={submitting}
                >
                  Join Waitlist If Full
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Tab 3: History ── */}
      {activeTab === 'history' && (
        <div className="tab-pane">
          <div className="table-card">
            <div className="table-card-header">
              <h3 className="table-title">Past &amp; Cancelled Appointments</h3>
              <span className="text-xs text-muted">Historical record of all consultation bookings</span>
            </div>

            <div className="table-responsive">
              <table className="modern-table" aria-label="Appointment History">
                <thead>
                  <tr>
                    <th scope="col">Date &amp; Time</th>
                    <th scope="col">Attending Physician</th>
                    <th scope="col">Facility Room</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historyAppointments.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="table-empty-cell">
                        No past or cancelled appointments on record.
                      </td>
                    </tr>
                  ) : (
                    historyAppointments.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <div className="datetime-cell">
                            <ClockIcon size={14} className="cell-icon" />
                            <span className="font-mono-tabular">{row.start}</span>
                          </div>
                        </td>
                        <td className="font-semibold">{row.doctor}</td>
                        <td className="text-muted">{row.room || 'Standard OPD'}</td>
                        <td>
                          <span className="status-pill status-cancelled">
                            <AlertTriangleIcon size={13} />
                            <span>Cancelled</span>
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
      )}

      {/* ── Tab 4: Waitlist Info ── */}
      {activeTab === 'waitlist' && (
        <div className="tab-pane">
          <div className="info-banner-card">
            <div className="banner-icon">
              <ActivityIcon size={24} />
            </div>
            <div className="banner-content">
              <h4>About the Priority Waitlist System</h4>
              <p>
                When a doctor&apos;s schedule is full, you can register for that exact time slot on our automated waitlist. If an existing patient cancels or reschedules, our C++ backend scheduler immediately promotes your request to a confirmed booking and reserves the room.
              </p>
            </div>
          </div>

          <div className="table-card p-6 mt-6">
            <h3 className="section-title">Need a slot that is already booked?</h3>
            <p className="text-sm text-muted mb-4">
              Use the booking screen to select your desired doctor and time, then click <strong>&quot;Join Waitlist If Full&quot;</strong>.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setActiveTab('book')}
            >
              Open Booking &amp; Waitlist Form
            </button>
          </div>
        </div>
      )}

      {/* ── Tab 5: Patient Profile ── */}
      {activeTab === 'profile' && (
        <div className="tab-pane">
          <div className="table-card p-6 max-w-xl mx-auto">
            <div className="form-card-title-row">
              <div className="modal-icon-badge primary">
                <UserIcon size={20} />
              </div>
              <div>
                <h3 className="section-title">Patient Profile Information</h3>
                <p className="text-xs text-muted">Your registered healthcare account details</p>
              </div>
            </div>

            <div className="meta-list mt-6">
              <div className="meta-row">
                <span className="meta-label">Patient Name</span>
                <span className="meta-val font-semibold">{user.username}</span>
              </div>
              <div className="meta-row">
                <span className="meta-label">System Role</span>
                <span className="badge-subtle badge-patient">{user.role}</span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Assigned Medical ID</span>
                <span className="meta-val font-mono">#PAT-{user.patient_id || 'DEMO'}</span>
              </div>
              <div className="meta-row">
                <span className="meta-label">Security Status</span>
                <span className="status-pill status-booked">
                  <ShieldIcon size={13} />
                  <span>Verified Patient Account</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Booking Modal (Callable from Hero Button) ── */}
      {isBookModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => {
          if (e.target === e.currentTarget && !submitting) setIsBookModalOpen(false);
        }}>
          <div className="modal-card modal-lg">
            <div className="modal-header">
              <div className="modal-title-group">
                <div className="modal-icon-badge primary">
                  <CalendarIcon size={22} />
                </div>
                <div>
                  <h3 className="modal-title">Book a Specialist Consultation</h3>
                  <p className="modal-subtitle">Reserve a confirmed clinical appointment slot.</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsBookModalOpen(false)}
                disabled={submitting}
                aria-label="Close dialog"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleBook}>
              <div className="modal-form-grid">
                <div className="form-group span-full">
                  <label htmlFor="modal-p-doc" className="field-label">
                    Attending Physician
                  </label>
                  <div className="select-with-icon">
                    <StethoscopeIcon size={18} className="field-icon" />
                    <select
                      id="modal-p-doc"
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
                  <label htmlFor="modal-p-room" className="field-label">
                    Consultation Room <span className="text-muted">(Optional)</span>
                  </label>
                  <div className="select-with-icon">
                    <BuildingIcon size={18} className="field-icon" />
                    <select
                      id="modal-p-room"
                      className="modern-input with-prefix"
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value)}
                    >
                      <option value="">Standard Consultation Room</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.kind})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <div className="label-row-with-action">
                    <label htmlFor="modal-p-time" className="field-label">
                      Date &amp; Time
                    </label>
                  </div>
                  <div className="input-with-icon">
                    <ClockIcon size={18} className="input-prefix-icon" />
                    <input
                      id="modal-p-time"
                      type="datetime-local"
                      step="1800"
                      className="modern-input with-prefix"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleJoinWaitlist}
                  disabled={submitting}
                >
                  Join Waitlist for Slot
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Booking…' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Cancellation Modal ── */}
      <ConfirmModal
        isOpen={Boolean(cancelModalItem)}
        title="Cancel Appointment"
        message={
          cancelModalItem
            ? `Are you sure you want to cancel your consultation with ${cancelModalItem.doctor} on ${cancelModalItem.start}? This slot will be released for waiting patients.`
            : ''
        }
        confirmText="Confirm Cancellation"
        cancelText="Keep Appointment"
        isDanger={true}
        isLoading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setCancelModalItem(null)}
      />
    </div>
  );
}
