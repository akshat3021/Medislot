import React, { useState, useEffect } from 'react';
import './style.css';
import { api } from './api';
import AuthLogin from './components/AuthLogin';
import Dashboard from './components/Dashboard';
import AppointmentsView from './components/AppointmentsView';
import PatientsView from './components/PatientsView';
import DoctorsView from './components/DoctorsView';
import IcuView from './components/IcuView';
import Waitlist from './components/Waitlist';
import ReportsView from './components/ReportsView';
import AuditView from './components/AuditView';
import SettingsView from './components/SettingsView';
import PatientPortal from './components/PatientPortal';
import {
  HospitalIcon,
  ActivityIcon,
  CalendarIcon,
  UsersIcon,
  StethoscopeIcon,
  BedIcon,
  ClockIcon,
  BarChartIcon,
  ShieldIcon,
  SettingsIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  UserIcon,
} from './components/Icons';

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  // Current Navigation View
  const [activeNav, setActiveNav] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [message, setMessage] = useState({ text: '', isError: false });

  // Update default view based on user role upon login
  const handleLoginSuccess = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    if (userData.role === 'patient') {
      setActiveNav('patient-portal');
    } else if (userData.role === 'doctor') {
      setActiveNav('appointments');
    } else {
      setActiveNav('overview');
    }
  };

  const handleSignOut = async () => {
    try {
      await api('/logout', 'POST');
    } catch {
      // ignore network errors on signout
    }
    setToken(null);
    setUser(null);
    sessionStorage.clear();
    setMessage({ text: 'Signed out securely.', isError: false });
  };

  // Close mobile sidebar on navigation
  const navigateTo = (nav) => {
    setActiveNav(nav);
    setMobileMenuOpen(false);
  };

  // Check if role is allowed to see this navigation item
  const canView = (nav) => {
    if (!user || !user.role) return false;
    const role = user.role;
    switch (nav) {
      case 'overview':
        return ['admin', 'reception'].includes(role);
      case 'appointments':
        return ['admin', 'reception', 'doctor'].includes(role);
      case 'patients':
        return ['admin', 'reception'].includes(role);
      case 'doctors':
        return ['admin', 'reception', 'doctor'].includes(role);
      case 'icu':
        return ['admin', 'reception', 'doctor'].includes(role);
      case 'waitlist':
        return ['admin', 'reception'].includes(role);
      case 'reports':
        return ['admin', 'reception'].includes(role);
      case 'audit':
        return role === 'admin';
      case 'settings':
        return true;
      default:
        return false;
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: ActivityIcon, reqRole: ['admin', 'reception'] },
    { id: 'appointments', label: 'Appointments', icon: CalendarIcon, reqRole: ['admin', 'reception', 'doctor'] },
    { id: 'patients', label: 'Patient Directory', icon: UsersIcon, reqRole: ['admin', 'reception'] },
    { id: 'doctors', label: 'Physicians & Rooms', icon: StethoscopeIcon, reqRole: ['admin', 'reception', 'doctor'] },
    { id: 'icu', label: 'ICU Bed Triage', icon: BedIcon, reqRole: ['admin', 'reception', 'doctor'] },
    { id: 'waitlist', label: 'Priority Waitlist', icon: ClockIcon, reqRole: ['admin', 'reception'] },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChartIcon, reqRole: ['admin', 'reception'] },
    { id: 'audit', label: 'Audit Trail', icon: ShieldIcon, reqRole: ['admin'] },
    { id: 'settings', label: 'Configuration', icon: SettingsIcon, reqRole: ['admin', 'reception', 'doctor'] },
  ];

  return (
    <div className="app-root">
      {/* ── Top Header Navigation Bar ── */}
      <header className="top-header">
        <div className="header-left">
          {user && user.role !== 'patient' && (
            <button
              type="button"
              className="btn-icon mobile-menu-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
            </button>
          )}

          <div className="header-brand-wrap" onClick={() => user && navigateTo(user.role === 'patient' ? 'patient-portal' : 'overview')}>
            <div className="brand-logo-icon">
              <HospitalIcon size={20} />
            </div>
            <div className="brand-titles">
              <span className="brand-name">Medislot</span>
              <span className="brand-badge">Clinical Platform</span>
            </div>
          </div>
        </div>

        <div className="header-center">
          <div className="system-health-tag">
            <span className="health-dot" />
            <span className="health-text">C++ Engine Live &bull; Semaphore Ready</span>
          </div>
        </div>

        <div className="header-right">
          {user ? (
            <div className="user-profile-widget">
              <div className="user-info-text">
                <span className="user-username">{user.username}</span>
                <span className={`badge-role-tag badge-${user.role}`}>
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                className="btn-signout"
                onClick={handleSignOut}
                title="Sign out of clinical account"
              >
                <LogOutIcon size={16} />
                <span className="signout-text">Sign out</span>
              </button>
            </div>
          ) : (
            <span className="text-xs text-muted">Authorized Portal</span>
          )}
        </div>
      </header>

      {/* ── Polished Message Banner ── */}
      {message.text && (
        <div className="notification-banner-container">
          <div
            role="status"
            aria-live="polite"
            className={`notification-banner ${message.isError ? 'banner-error' : 'banner-success'}`}
          >
            <div className="banner-icon-side">
              {message.isError ? <AlertCircleIcon size={18} /> : <CheckCircleIcon size={18} />}
            </div>
            <span className="banner-text-content">{message.text}</span>
            <button
              type="button"
              className="banner-close-btn"
              onClick={() => setMessage({ text: '', isError: false })}
              aria-label="Dismiss alert"
            >
              <XIcon size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Main Application Area ── */}
      {!token || !user ? (
        <main className="main-login-area">
          <AuthLogin onLoginSuccess={handleLoginSuccess} setMessage={setMessage} />
        </main>
      ) : user.role === 'patient' ? (
        <main className="main-patient-area">
          <PatientPortal user={user} setMessage={setMessage} />
        </main>
      ) : (
        <div className="dashboard-layout">
          {/* ── Sidebar Navigation ── */}
          <aside className={`sidebar-nav ${mobileMenuOpen ? 'mobile-open' : ''}`}>
            <div className="sidebar-section-title">Clinical Operations</div>
            <nav className="nav-items-list" aria-label="Hospital modules">
              {navItems.map((item) => {
                if (!item.reqRole.includes(user.role)) return null;
                const IconComponent = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-button ${isActive ? 'active' : ''}`}
                    onClick={() => navigateTo(item.id)}
                  >
                    <IconComponent size={18} className="nav-icon" />
                    <span className="nav-label">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="sidebar-footer">
              <div className="sidebar-system-card">
                <span className="text-xs text-muted">Medislot Hospital System</span>
                <span className="text-2xs font-mono text-muted">v2.4 &bull; Mutex Protected</span>
              </div>
            </div>
          </aside>

          {/* ── Mobile Backdrop ── */}
          {mobileMenuOpen && (
            <div
              className="mobile-nav-backdrop"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}

          {/* ── Main Content Body ── */}
          <main className="content-area">
            {activeNav === 'overview' && canView('overview') && (
              <Dashboard user={user} setMessage={setMessage} onNavigate={navigateTo} />
            )}
            {activeNav === 'appointments' && canView('appointments') && (
              <AppointmentsView user={user} setMessage={setMessage} />
            )}
            {activeNav === 'patients' && canView('patients') && (
              <PatientsView user={user} setMessage={setMessage} onBookForPatient={() => navigateTo('appointments')} />
            )}
            {activeNav === 'doctors' && canView('doctors') && (
              <DoctorsView setMessage={setMessage} />
            )}
            {activeNav === 'icu' && canView('icu') && (
              <IcuView user={user} setMessage={setMessage} />
            )}
            {activeNav === 'waitlist' && canView('waitlist') && (
              <Waitlist user={user} setMessage={setMessage} />
            )}
            {activeNav === 'reports' && canView('reports') && (
              <ReportsView setMessage={setMessage} />
            )}
            {activeNav === 'audit' && canView('audit') && (
              <AuditView setMessage={setMessage} />
            )}
            {activeNav === 'settings' && canView('settings') && (
              <SettingsView user={user} />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
