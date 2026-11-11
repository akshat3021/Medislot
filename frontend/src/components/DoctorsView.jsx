import React, { useState, useEffect } from 'react';
import { api } from '../api';
import {
  StethoscopeIcon,
  BuildingIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
} from './Icons';

export default function DoctorsView({ setMessage }) {
  const [doctors, setDoctors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [docs, rms, st] = await Promise.all([
          api('/doctors'),
          api('/rooms'),
          api('/stats'),
        ]);
        setDoctors(docs || []);
        setRooms(rms || []);
        setStats(st.per_doctor || []);
      } catch (err) {
        setMessage({ text: err.message, isError: true });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getDoctorBookings = (doctorName) => {
    const found = stats.find((s) => s.doctor === doctorName);
    return found ? found.booked : 0;
  };

  return (
    <div className="module-container">
      <div className="module-header">
        <div>
          <h2 className="module-title">Physicians &amp; Facilities</h2>
          <p className="module-subtitle">
            Attending clinical staff, specializations, and designated consultation rooms.
          </p>
        </div>
      </div>

      <div className="section-title-row">
        <h3>Attending Medical Staff</h3>
        <span className="badge-subtle badge-doctor">{doctors.length} Doctors on Roster</span>
      </div>

      <div className="doctors-cards-grid">
        {loading ? (
          <div className="table-card p-6 text-center w-full">Loading doctors…</div>
        ) : (
          doctors.map((d) => {
            const bookings = getDoctorBookings(d.name);
            return (
              <div key={d.id} className="doctor-profile-card">
                <div className="doctor-card-top">
                  <div className="doctor-avatar-circle">
                    <StethoscopeIcon size={24} />
                  </div>
                  <div>
                    <h4 className="doctor-card-name">{d.name}</h4>
                    <span className="doctor-card-specialty">{d.specialty}</span>
                  </div>
                </div>

                <div className="doctor-card-meta">
                  <div className="meta-item">
                    <span className="meta-label">Designated Staff ID</span>
                    <span className="meta-val font-mono-tabular">#DOC-{d.id}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Confirmed Appointments</span>
                    <span className="meta-val font-mono-tabular font-semibold text-primary">
                      {bookings} Booked
                    </span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Clinical Status</span>
                    <span className="status-pill status-booked">
                      <CheckCircleIcon size={12} />
                      <span>On Duty</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="section-title-row mt-8">
        <h3>Hospital Facility &amp; Consultation Rooms</h3>
        <span className="badge-subtle badge-reception">{rooms.length} Operational Rooms</span>
      </div>

      <div className="rooms-cards-grid">
        {loading ? (
          <div className="table-card p-6 text-center w-full">Loading rooms…</div>
        ) : (
          rooms.map((r) => (
            <div key={r.id} className="room-card">
              <div className="room-card-header">
                <div className="room-icon-badge">
                  <BuildingIcon size={20} />
                </div>
                <div>
                  <h4 className="room-name">{r.name}</h4>
                  <span className="room-kind-pill">{r.kind}</span>
                </div>
              </div>
              <p className="room-desc">
                {r.kind === 'operation'
                  ? 'Sterile surgical suite with full monitoring equipment.'
                  : 'Outpatient consultation room for patient evaluations.'}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
