import React, { useState } from 'react';
import { api } from '../api';
import {
  HospitalIcon,
  ShieldIcon,
  ActivityIcon,
  BedIcon,
  EyeIcon,
  EyeOffIcon,
  UserIcon,
  CheckCircleIcon,
} from './Icons';

export default function AuthLogin({ onLoginSuccess, setMessage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setMessage({ text: 'Please enter both username and password.', isError: true });
      return;
    }

    setLoading(true);
    setMessage({ text: '', isError: false });

    try {
      const data = await api('/login', 'POST', { username, password });
      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('user', JSON.stringify(data));
      onLoginSuccess(data, data.token);
      setMessage({ text: `Welcome back, ${data.username}!`, isError: false });
    } catch (err) {
      setMessage({ text: err.message || 'Authentication failed. Please verify credentials.', isError: true });
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (user, pass) => {
    setUsername(user);
    setPassword(pass);
  };

  const demoAccounts = [
    {
      role: 'Admin',
      user: 'admin',
      pass: 'admin123',
      desc: 'Full system oversight, audit logs & config',
      badge: 'System Admin',
      badgeClass: 'badge-admin',
    },
    {
      role: 'Reception',
      user: 'reception',
      pass: 'reception123',
      desc: 'Patient intake, desk bookings & waitlist triage',
      badge: 'Front Desk',
      badgeClass: 'badge-reception',
    },
    {
      role: 'Doctor',
      user: 'drmehta',
      pass: 'doctor123',
      desc: 'Dr. Meera Mehta (Cardiology) schedule & ICU triage',
      badge: 'Cardiology',
      badgeClass: 'badge-doctor',
    },
    {
      role: 'Patient (Alice)',
      user: 'alice',
      pass: 'patient123',
      desc: 'Personal appointments, history & slot waitlist',
      badge: 'Patient Portal',
      badgeClass: 'badge-patient',
    },
    {
      role: 'Patient (Bob)',
      user: 'bob',
      pass: 'patient123',
      desc: 'Patient appointment scheduling & records',
      badge: 'Patient Portal',
      badgeClass: 'badge-patient',
    },
  ];

  return (
    <div className="login-split-container">
      {/* ── Left Pane: Medical Visual & Clinical Capabilities ── */}
      <div className="login-hero-pane">
        <div className="login-hero-content">
          <div className="login-hero-brand">
            <div className="brand-badge-icon">
              <HospitalIcon size={26} />
            </div>
            <div className="brand-text">
              <span className="brand-title">Medislot</span>
              <span className="brand-tag">Clinical OS</span>
            </div>
          </div>

          <div className="hero-headline-block">
            <div className="hero-status-pill">
              <span className="pulse-dot" />
              <span>C++ High-Performance Clinical Engine</span>
            </div>
            <h1 className="hero-title">
              Precision clinical scheduling &amp; critical care orchestration.
            </h1>
            <p className="hero-subtitle">
              Enterprise-grade hospital resource management featuring zero-race appointment concurrency, automated ICU bed counting semaphore triage, and strict role segregation.
            </p>
          </div>

          <div className="hero-features-list">
            <div className="feature-item">
              <div className="feature-icon">
                <ShieldIcon size={20} />
              </div>
              <div className="feature-text">
                <strong>Atomic Concurrency Guarantee</strong>
                <p>PostgreSQL partial unique indexes eliminate double-booking at the relational engine level.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <BedIcon size={20} />
              </div>
              <div className="feature-text">
                <strong>ICU Semaphore Scheduling</strong>
                <p>Dynamic triage queue automatically admits high-priority emergency patients as beds free up.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <ActivityIcon size={20} />
              </div>
              <div className="feature-text">
                <strong>Immutable Audit Logging</strong>
                <p>Real-time forensic tracking of clinical actions, cancellations, and doctor allocations.</p>
              </div>
            </div>
          </div>

          <div className="hero-footer">
            <div className="uptime-metric">
              <CheckCircleIcon size={16} />
              <span>99.99% Clinical Uptime</span>
            </div>
            <span className="bullet-sep">&bull;</span>
            <span>Version 2.4 Enterprise</span>
          </div>
        </div>
      </div>

      {/* ── Right Pane: Modern Authentication Form ── */}
      <div className="login-form-pane">
        <div className="login-form-card">
          <div className="form-card-header">
            <div className="mobile-brand-row">
              <div className="brand-badge-icon-sm">
                <HospitalIcon size={20} />
              </div>
              <span className="mobile-brand-name">Medislot</span>
            </div>
            <h2 className="form-card-title">Sign in to your clinical workspace</h2>
            <p className="form-card-subtitle">
              Please enter your authorized credentials to access clinical modules.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="login-actual-form">
            <div className="form-group">
              <label htmlFor="username" className="field-label">
                Username or Staff ID
              </label>
              <div className="input-with-icon">
                <span className="input-prefix-icon">
                  <UserIcon size={18} />
                </span>
                <input
                  id="username"
                  type="text"
                  className="modern-input with-prefix"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin, reception, drmehta, alice"
                  required
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <div className="label-row-with-action">
                <label htmlFor="password" className="field-label">
                  Password
                </label>
              </div>
              <div className="input-with-icon">
                <span className="input-prefix-icon">
                  <ShieldIcon size={18} />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="modern-input with-prefix with-suffix"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your security password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-suffix-action"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex="-1"
                >
                  {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary btn-submit-login"
              disabled={loading}
            >
              {loading ? (
                <span className="btn-spinner-content">
                  <span className="btn-spinner" /> Authenticating…
                </span>
              ) : (
                'Sign In to Medislot'
              )}
            </button>
          </form>

          {/* ── Demo Accounts Selector ── */}
          <div className="demo-accounts-section">
            <div className="demo-accounts-header">
              <span className="demo-label">Demo Quick Sign-in</span>
              <span className="demo-hint">Click a profile to pre-fill</span>
            </div>

            <div className="demo-accounts-grid">
              {demoAccounts.map((account) => {
                const isSelected = username === account.user;
                return (
                  <button
                    key={account.user}
                    type="button"
                    className={`demo-account-pill ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleQuickLogin(account.user, account.pass)}
                  >
                    <div className="demo-pill-top">
                      <span className="demo-pill-name">{account.role}</span>
                      <span className={`badge-subtle ${account.badgeClass}`}>
                        {account.badge}
                      </span>
                    </div>
                    <span className="demo-pill-desc">{account.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-card-footer">
            <p className="security-notice">
              Protected by encrypted session verification &bull; Medislot C++ Engine
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
