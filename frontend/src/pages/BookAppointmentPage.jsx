import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  Stethoscope,
  Video
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookAppointment, fetchDoctors } from '../services/api';
import Toast from '../components/Toast';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(yyyyMmDd) {
  if (!yyyyMmDd || !yyyyMmDd.includes('-')) return yyyyMmDd || '-';
  const [year, month, day] = yyyyMmDd.split('-');
  return `${day}/${month}/${year}`;
}

function getInitials(name) {
  if (!name) return 'DR';
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Controlled inputs for doctor, date, time slot, and visit type
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  useEffect(() => {
    let isMounted = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      try {
        const result = await fetchDoctors();
        if (!isMounted) return;
        setDoctors(result.doctors);

        const firstAvailable = result.doctors.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (result.doctors.length > 0) {
          setDoctorId(result.doctors[0]._id);
        }
      } catch (err) {
        if (isMounted) {
          setError('Unable to load doctors list. Please refresh the page.');
        }
      } finally {
        if (isMounted) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();

    return () => {
      isMounted = false;
    };
  }, []);

  // Derive consultation fee and payable fee directly during render (no useState)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const consultationFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;
  const videoSavings = consultationFee - payableFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const response = await bookAppointment(
        {
          doctorId,
          date,
          timeSlot,
          visitType
        },
        token
      );
      const apptNo = response.data.appointmentNo;
      setBookedAppointmentNo(apptNo);
      setToast({
        message: `Appointment ${apptNo} confirmed!`,
        type: 'success'
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const message = err.message || 'Failed to book appointment.';
      setError(message);
      setToast({ message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-enter">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Stethoscope size={14} />
            <span>Instant Slot Reservation</span>
          </div>
          <h1>Book Clinic Appointment</h1>
          <p className="page-subtitle">
            Choose your specialist, select an open morning slot, and confirm your visit type.
          </p>
        </div>

        <div className="header-actions">
          <Link to="/my-appointments" className="btn btn-secondary">
            <span>View My Appointments</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {bookedAppointmentNo && (
        <div className="booking-success-box" role="status">
          <h3>
            <CheckCircle2 size={20} />
            <span>Appointment Confirmed</span>
          </h3>
          <p style={{ margin: '0 0 0.75rem', color: '#0f172a', fontSize: '0.94rem' }}>
            Your booking has been locked in for{' '}
            <strong>{selectedDoctor?.name}</strong> on{' '}
            <strong className="tabular">{formatDisplayDate(date)}</strong> at{' '}
            <strong className="tabular">{timeSlot}</strong>. Appointment No:{' '}
            <span className="booking-code">{bookedAppointmentNo}</span>
          </p>
          <Link to="/my-appointments" className="btn btn-teal btn-sm">
            <span>Go to My Appointments</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="booking-layout">
        <div className="booking-steps">
          {/* STEP 1: Select Doctor */}
          <div className="step-card stagger-item" style={{ '--stagger-index': 0 }}>
            <div className="step-header">
              <span className="step-number">1</span>
              <div>
                <h2>Select a Specialist</h2>
              </div>
            </div>

            {loadingDoctors ? (
              <div className="doctor-cards-grid">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="skeleton-card">
                    <div className="skeleton skeleton-line w-40" />
                    <div className="skeleton skeleton-line w-85" />
                    <div className="skeleton skeleton-line w-65" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="doctor-cards-grid" role="radiogroup" aria-label="Select Doctor">
                {doctors.map((doc) => {
                  const isSelected = doc._id === doctorId;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setDoctorId(doc._id)}
                      className={`doctor-select-card ${isSelected ? 'selected' : ''} ${
                        !doc.isAvailable ? 'unavailable' : ''
                      }`}
                    >
                      <div className="doc-card-head">
                        <span className="doc-avatar">{getInitials(doc.name)}</span>
                        <span className={`avail-tag ${doc.isAvailable ? 'yes' : 'no'}`}>
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <div>
                        <div className="doc-card-name">{doc.name}</div>
                        <div className="doc-card-spec">{doc.specialization}</div>
                      </div>
                      <div className="doc-card-fee tabular">₹{doc.consultationFee} / visit</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* STEP 2: Date & Time Slot */}
          <div className="step-card stagger-item" style={{ '--stagger-index': 1 }}>
            <div className="step-header">
              <span className="step-number">2</span>
              <h2>Choose Date & Morning Slot</h2>
            </div>

            <div className="form-stack">
              <div className="form-group">
                <label htmlFor="appointment-date">Appointment Date</label>
                <div className="input-wrapper" style={{ maxWidth: 280 }}>
                  <span className="input-icon">
                    <Calendar size={16} />
                  </span>
                  <input
                    id="appointment-date"
                    className="input-field has-left-icon tabular"
                    type="date"
                    value={date}
                    min={getTodayDateString()}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Available Clinic Slots (30-min intervals)</label>
                <div className="slot-grid" role="radiogroup" aria-label="Time Slot">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      role="radio"
                      aria-checked={timeSlot === slot}
                      className={`slot-btn tabular ${timeSlot === slot ? 'selected' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3: Visit Type */}
          <div className="step-card stagger-item" style={{ '--stagger-index': 2 }}>
            <div className="step-header">
              <span className="step-number">3</span>
              <h2>Select Visit Type</h2>
            </div>

            <div className="visit-cards" role="radiogroup" aria-label="Visit Type">
              <button
                type="button"
                role="radio"
                aria-checked={visitType === 'in-person'}
                className={`visit-card ${visitType === 'in-person' ? 'selected' : ''}`}
                onClick={() => setVisitType('in-person')}
              >
                <div className="visit-card-top">
                  <MapPin size={18} color="#2563EB" />
                </div>
                <strong>In-person Visit</strong>
                <span>Standard clinic consultation at MediSlot reception.</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={visitType === 'video'}
                className={`visit-card ${visitType === 'video' ? 'selected' : ''}`}
                onClick={() => setVisitType('video')}
              >
                <div className="visit-card-top">
                  <Video size={18} color="#0D9488" />
                  <span className="discount-badge">Save 20%</span>
                </div>
                <strong>Video Consultation</strong>
                <span>Consult remotely online at 80% of the clinic fee.</span>
              </button>
            </div>
          </div>
        </div>

        {/* STEP 4: Sticky Live Booking Summary */}
        <aside className="summary-card stagger-item" style={{ '--stagger-index': 3 }}>
          <div className="summary-card-head">
            <span className="summary-card-eyebrow">Appointment Receipt</span>
            <h2>Booking Summary</h2>
          </div>

          <div className="summary-card-body">
            <div className="summary-rows">
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor ? selectedDoctor.name : 'Select a doctor'}</strong>
              </div>

              <div className="summary-row">
                <span>Specialization</span>
                <strong>{selectedDoctor ? selectedDoctor.specialization : '-'}</strong>
              </div>

              <div className="summary-row">
                <span>Date</span>
                <strong className="tabular">{formatDisplayDate(date)}</strong>
              </div>

              <div className="summary-row">
                <span>Time Slot</span>
                <strong className="tabular">
                  <Clock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {timeSlot}
                </strong>
              </div>

              <div className="summary-row">
                <span>Visit Type</span>
                <strong style={{ textTransform: 'capitalize' }}>{visitType}</strong>
              </div>

              <div className="summary-row">
                <span>Consultation Fee</span>
                <strong className="tabular">₹{consultationFee}</strong>
              </div>

              {visitType === 'video' && selectedDoctor && (
                <div className="summary-row">
                  <span>Video Discount (20%)</span>
                  <strong className="tabular" style={{ color: '#0D9488' }}>
                    -₹{videoSavings}
                  </strong>
                </div>
              )}
            </div>

            <div className="summary-total">
              <span className="summary-total-label">Payable fee:</span>
              <span className="summary-total-amount tabular">₹{payableFee}</span>
            </div>

            {selectedDoctor && !selectedDoctor.isAvailable && (
              <div className="alert alert-error" style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>This specialist is currently unavailable for new bookings.</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary-gradient btn-block btn-lg"
              disabled={submitting || !doctorId || loadingDoctors}
            >
              {submitting && <Loader2 size={16} className="spinner" />}
              <span>{submitting ? 'Confirming Slot...' : 'Book Appointment'}</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                marginTop: '0.9rem',
                fontSize: '0.78rem',
                color: '#64748b'
              }}
            >
              <ShieldCheck size={15} color="#0D9488" />
              <span>Final fee and slot availability are verified by the clinic server.</span>
            </div>
          </div>
        </aside>
      </form>
    </section>
  );
}

export default BookAppointmentPage;
