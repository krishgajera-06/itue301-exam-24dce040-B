import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
  Video
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

const HERO_FEATURES = [
  {
    number: '01',
    title: 'Smart Slot Protection',
    description: 'Prevent conflicting bookings with automatic availability validation.',
    icon: ShieldCheck
  },
  {
    number: '02',
    title: 'Flexible Consultations',
    description: 'Choose in-person or video visits with transparent consultation pricing.',
    icon: Video
  },
  {
    number: '03',
    title: 'Real-Time Visit Tracking',
    description: 'Follow every appointment from booking to consultation completion.',
    icon: Activity
  }
];

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Login & registration controlled state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const result = await loginUser(email, password);
      login(result.user, result.token);
      if (result.user.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/my-appointments');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      await registerUser({ name, email, password, phone });
      setSuccessMessage('Patient account created. Sign in with your email and password.');
      setIsRegisterMode(false);
      setPassword('');
    } catch (err) {
      setError(err.message || 'Registration failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (registerMode) => {
    setIsRegisterMode(registerMode);
    setError('');
    setSuccessMessage('');
    setShowPassword(false);
  };

  const fillDemoAccount = (demoEmail, demoPass) => {
    setIsRegisterMode(false);
    setError('');
    setSuccessMessage('');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <section className="auth-split">
      {/* Left Hero Showcase */}
      <div className="auth-hero">
        <div className="auth-hero-grid" aria-hidden="true" />
        <div className="auth-hero-glow" aria-hidden="true" />
        <div className="auth-hero-glow-secondary" aria-hidden="true" />

        {/* Subtle Medical Pulse Waveform SVG */}
        <svg
          className="auth-hero-wave"
          viewBox="0 0 640 150"
          fill="none"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <path
            d="M0 90H150L178 36L206 124L234 62L258 90H350L374 44L398 112L424 72L446 90H640"
            stroke="url(#pulseGrad)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="pulseGrad" x1="0" y1="0" x2="640" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.03" />
              <stop offset="45%" stopColor="#14B8A6" stopOpacity="0.48" />
              <stop offset="78%" stopColor="#2563EB" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.03" />
            </linearGradient>
          </defs>
        </svg>

        <div className="auth-hero-inner">
          <span className="hero-eyebrow">
            <span className="hero-eyebrow-dot" />
            <span>MediSlot Health OS</span>
          </span>

          <div className="hero-headline-block">
            <h1>
              Healthcare scheduling,
              <br />
              <span>reimagined.</span>
            </h1>
            <p className="hero-subcopy">
              One seamless platform for managing appointments, connecting patients with doctors, and
              making every consultation simpler.
            </p>
          </div>

          <div className="hero-features">
            {HERO_FEATURES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.number}
                  className="hero-feature-row"
                  style={{ '--hero-delay': `${(idx + 1) * 70}ms` }}
                >
                  <div className="hero-feature-icon">
                    <Icon size={17} />
                  </div>
                  <div className="hero-feature-text">
                    <div className="hero-feature-title">
                      <span className="hero-feature-num">{item.number}</span>
                      <span>{item.title}</span>
                    </div>
                    <p>{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Dashboard Preview Stack */}
        <div className="hero-preview-float">
          <div className="hero-preview-header">
            <span className="hero-preview-label">
              <Calendar size={14} />
              <span>Sample Clinic Queue</span>
            </span>
            <span className="hero-preview-time tabular">09:30 AM</span>
          </div>

          <div className="hero-preview-body">
            <div className="hero-preview-doc-row">
              <span className="hero-preview-avatar">
                <Stethoscope size={16} />
              </span>
              <div>
                <div className="hero-preview-doc">Dr. Priya Patel</div>
                <div className="hero-preview-spec">Dermatologist · Video Consultation</div>
              </div>
            </div>

            <span className="hero-preview-status">
              <span className="hero-preview-status-dot" />
              Checked-In
            </span>
          </div>

          <div className="hero-preview-divider" />

          <div className="hero-preview-mini-row">
            <span className="hero-preview-mini-time tabular">10:00 AM</span>
            <span className="hero-preview-mini-doc">Dr. Rahul Shah · Cardiologist</span>
            <span className="hero-preview-mini-badge">Booked</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Area */}
      <div className="auth-form-pane">
        <div className="auth-card-shell">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>{isRegisterMode ? 'Create your account' : 'Welcome back'}</h2>
              <p>
                {isRegisterMode
                  ? 'Register as a patient to book and track your clinic appointments.'
                  : 'Sign in to continue to your MediSlot workspace.'}
              </p>
            </div>

            {/* Premium Segmented Control */}
            <div className="segmented-control" role="tablist" aria-label="Authentication mode">
              <span
                className={`segmented-indicator ${isRegisterMode ? 'right' : 'left'}`}
                aria-hidden="true"
              />
              <button
                type="button"
                role="tab"
                aria-selected={!isRegisterMode}
                className={!isRegisterMode ? 'segmented-btn active' : 'segmented-btn'}
                onClick={() => switchMode(false)}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegisterMode}
                className={isRegisterMode ? 'segmented-btn active' : 'segmented-btn'}
                onClick={() => switchMode(true)}
              >
                Register Patient
              </button>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="alert alert-success" role="status">
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{successMessage}</span>
              </div>
            )}

            {!isRegisterMode ? (
              <form onSubmit={handleLoginSubmit} className="form-stack auth-form-anim" key="login">
                <div className="form-group">
                  <label htmlFor="login-email">Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Mail size={16} />
                    </span>
                    <input
                      id="login-email"
                      className="input-field has-left-icon"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="login-password">Password</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      id="login-password"
                      className="input-field has-left-icon has-right-btn"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary-gradient btn-block btn-lg"
                  disabled={loading}
                >
                  {loading && <Loader2 size={16} className="spinner" />}
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleRegisterSubmit}
                className="form-stack auth-form-anim"
                key="register"
              >
                <div className="form-group">
                  <label htmlFor="reg-name">Full Name</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <User size={16} />
                    </span>
                    <input
                      id="reg-name"
                      className="input-field has-left-icon"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Patel"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-email">Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Mail size={16} />
                    </span>
                    <input
                      id="reg-email"
                      className="input-field has-left-icon"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-phone">Phone Number (10 digits)</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Phone size={16} />
                    </span>
                    <input
                      id="reg-phone"
                      className="input-field has-left-icon"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      pattern="[0-9]{10}"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="reg-password">Password (min 6 characters)</label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Lock size={16} />
                    </span>
                    <input
                      id="reg-password"
                      className="input-field has-left-icon has-right-btn"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary-gradient btn-block btn-lg"
                  disabled={loading}
                >
                  {loading && <Loader2 size={16} className="spinner" />}
                  <span>{loading ? 'Creating Account...' : 'Create Patient Account'}</span>
                </button>
              </form>
            )}

            {/* Refined Demo Access Cards */}
            <div className="demo-accounts">
              <div className="demo-accounts-header">
                <span>Demo Accounts</span>
                <span className="demo-accounts-hint">Click to fill credentials</span>
              </div>
              <div className="demo-cards">
                <button
                  type="button"
                  className="demo-card-btn"
                  onClick={() => fillDemoAccount('patient@medislot.com', 'Patient@123')}
                >
                  <div className="demo-card-top">
                    <span className="demo-card-icon patient">
                      <User size={15} />
                    </span>
                    <span className="demo-role-badge patient">Patient</span>
                  </div>
                  <div className="demo-card-title-row">
                    <strong className="demo-card-title">Patient Demo</strong>
                    <ArrowUpRight size={13} className="demo-card-arrow" />
                  </div>
                  <span className="demo-card-email">patient@medislot.com</span>
                </button>

                <button
                  type="button"
                  className="demo-card-btn"
                  onClick={() => fillDemoAccount('doctor@medislot.com', 'Doctor@123')}
                >
                  <div className="demo-card-top">
                    <span className="demo-card-icon doctor">
                      <Stethoscope size={15} />
                    </span>
                    <span className="demo-role-badge doctor">Doctor</span>
                  </div>
                  <div className="demo-card-title-row">
                    <strong className="demo-card-title">Doctor Demo</strong>
                    <ArrowUpRight size={13} className="demo-card-arrow" />
                  </div>
                  <span className="demo-card-email">doctor@medislot.com</span>
                </button>
              </div>
            </div>
          </div>

          <div className="auth-trust-footer">
            <ShieldCheck size={14} color="#0D9488" />
            <span>JWT-secured clinic access · Real-time slot conflict guard</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
