import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  Stethoscope,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';
import {
  fetchAllAppointments,
  fetchDoctors,
  toggleDoctorAvailability,
  updateAppointmentStatus
} from '../services/api';

const STATUS_SEQUENCE = ['booked', 'checked-in', 'in-consultation', 'completed'];

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed'
};

const NEXT_ACTION_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit'
};

const STATUS_PILL_STYLES = {
  booked: { backgroundColor: '#eaf2ff', color: '#1d4ed8', borderColor: '#bfdbfe' },
  'checked-in': { backgroundColor: '#f3e8ff', color: '#7e22ce', borderColor: '#e9d5ff' },
  'in-consultation': { backgroundColor: '#e6f7f4', color: '#0f766e', borderColor: '#99f6e4' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#bbf7d0' },
  cancelled: { backgroundColor: '#fee2e2', color: '#b91c1c', borderColor: '#fecaca' }
};

function formatDateDDMMYYYY(dateInput) {
  const dateObj = new Date(dateInput);
  if (Number.isNaN(dateObj.getTime())) return '-';
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const year = dateObj.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function DoctorPanel() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Enforce doctor-only access inside the component as well
  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  useEffect(() => {
    let isMounted = true;

    async function loadDoctorData() {
      setLoading(true);
      setError('');
      try {
        const [apptsData, doctorsRes] = await Promise.all([
          fetchAllAppointments(token),
          fetchDoctors()
        ]);
        if (isMounted) {
          setAppointments(apptsData);
          setDoctors(doctorsRes.doctors);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (isMounted) {
          setError(err.message || 'Unable to load doctor panel data.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDoctorData();

    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (appointment) => {
    const nextStatus = NEXT_STATUS_MAP[appointment.status];
    if (!nextStatus) return;

    setError('');
    setBusyId(appointment._id);

    try {
      const result = await updateAppointmentStatus(appointment._id, nextStatus, token);
      const updated = result.data;
      setAppointments((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      setToast({
        message: `${updated.appointmentNo} moved to "${updated.status}".`,
        type: 'success'
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const message = err.message || 'Failed to update appointment status.';
      setError(message);
      setToast({ message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAvailability = async (doctor) => {
    setError('');
    setBusyId(doctor._id);

    try {
      const result = await toggleDoctorAvailability(doctor._id, token);
      const updatedDoc = result.data;
      setDoctors((prev) => prev.map((d) => (d._id === updatedDoc._id ? updatedDoc : d)));
      setToast({
        message: `${updatedDoc.name} marked ${
          updatedDoc.isAvailable ? 'Available' : 'Unavailable'
        } (cache cleared).`,
        type: 'success'
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const message = err.message || 'Failed to update doctor availability.';
      setError(message);
      setToast({ message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  // Real clinical summary metrics derived from fetched appointments & doctors
  const activeQueueCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <section className="page-enter">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Clinical Workspace Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Stethoscope size={14} />
            <span>Doctor Clinical Workspace</span>
          </div>
          <h1>Doctor Panel — Visit Management</h1>
          <p className="page-subtitle">
            Signed in as <strong>{user?.name || 'Doctor'}</strong>. Advance patient visits
            through stages and manage specialist availability.
          </p>
        </div>

        <div className="user-chip" style={{ padding: '0.45rem 0.9rem' }}>
          <Activity size={16} color="#0D9488" />
          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#10243A' }}>
            Forward Flow: Booked → Checked-In → Consultation → Completed
          </span>
        </div>
      </div>

      {/* Overview Metrics */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Clinic Visits</div>
            <div className="kpi-value tabular">{appointments.length}</div>
          </div>
          <span className="kpi-icon blue">
            <CalendarCheck size={20} />
          </span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Queue</div>
            <div className="kpi-value tabular">{activeQueueCount}</div>
          </div>
          <span className="kpi-icon teal">
            <Clock size={20} />
          </span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Completed Visits</div>
            <div className="kpi-value tabular">{completedCount}</div>
          </div>
          <span className="kpi-icon green">
            <CheckCircle2 size={20} />
          </span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Available Specialists</div>
            <div className="kpi-value tabular">
              {availableDoctorsCount}/{doctors.length}
            </div>
          </div>
          <span className="kpi-icon blue">
            <Users size={20} />
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card">
          <div className="skeleton skeleton-line w-40" style={{ marginBottom: 14 }} />
          <div className="skeleton skeleton-line w-85" style={{ marginBottom: 10 }} />
          <div className="skeleton skeleton-line w-65" />
        </div>
      ) : (
        <div className="doctor-workspace-grid">
          {/* Appointment Status Updates */}
          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Patient Appointment Queue & Status Transitions</h2>
                <p>Strictly forward-only clinical workflow; backward or skipped moves are blocked.</p>
              </div>
            </div>

            {appointments.length === 0 ? (
              <p style={{ color: '#64748b', margin: 0 }}>No appointments scheduled yet.</p>
            ) : (
              <div className="table-scroll">
                <table className="clinical-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date & Slot</th>
                      <th>Type</th>
                      <th>Stage</th>
                      <th>Status</th>
                      <th>Next Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const nextStatus = NEXT_STATUS_MAP[appt.status];
                      const pillStyle = STATUS_PILL_STYLES[appt.status] || STATUS_PILL_STYLES.cancelled;
                      const currentStepIdx = STATUS_SEQUENCE.indexOf(appt.status);

                      return (
                        <tr key={appt._id}>
                          <td>
                            <span className="appt-no-badge tabular">{appt.appointmentNo}</span>
                          </td>
                          <td>
                            <strong>{appt.patientId?.name || 'Patient'}</strong>
                          </td>
                          <td>{appt.doctorId?.name || 'Doctor'}</td>
                          <td className="tabular">
                            {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                          </td>
                          <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                          <td>
                            {appt.status === 'cancelled' ? (
                              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>—</span>
                            ) : (
                              <div className="pipeline-steps" title={`Stage ${currentStepIdx + 1} of 4`}>
                                {STATUS_SEQUENCE.map((step, idx) => (
                                  <span
                                    key={step}
                                    className={`pipeline-dot ${
                                      idx < currentStepIdx
                                        ? 'done'
                                        : idx === currentStepIdx
                                          ? 'active'
                                          : ''
                                    }`}
                                  />
                                ))}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className="status-pill" style={pillStyle}>
                              <span className="status-dot" />
                              {appt.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-teal btn-sm"
                                disabled={busyId === appt._id}
                                onClick={() => handleAdvanceStatus(appt)}
                              >
                                {busyId === appt._id ? (
                                  <Loader2 size={14} className="spinner" />
                                ) : (
                                  <ArrowRight size={14} />
                                )}
                                <span>{NEXT_ACTION_LABEL[appt.status]}</span>
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                                No further transitions
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Doctor Availability Control */}
          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Specialist Availability Control</h2>
                <p>
                  Toggling availability updates MongoDB and invalidates the <code>doctors:all</code>{' '}
                  in-memory cache immediately.
                </p>
              </div>
            </div>

            <div className="availability-grid">
              {doctors.map((doc) => (
                <div key={doc._id} className="availability-card">
                  <div>
                    <div style={{ fontWeight: 700, color: '#10243A' }}>{doc.name}</div>
                    <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
                      {doc.specialization} · <span className="tabular">₹{doc.consultationFee}</span>
                    </div>
                    <span
                      className={`avail-tag ${doc.isAvailable ? 'yes' : 'no'}`}
                      style={{ display: 'inline-block', marginTop: '0.45rem' }}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={doc.isAvailable}
                    aria-label={`Toggle availability for ${doc.name}`}
                    disabled={busyId === doc._id}
                    onClick={() => handleToggleAvailability(doc)}
                    className={`switch-btn ${doc.isAvailable ? 'on' : ''}`}
                  >
                    <span className="switch-knob" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DoctorPanel;
