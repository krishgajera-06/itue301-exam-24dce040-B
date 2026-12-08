import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Search,
  Stethoscope,
  XCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';
import Toast from '../components/Toast';
import { cancelAppointmentById, fetchMyAppointments } from '../services/api';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

function getFormattedToday() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function MyAppointmentsPage() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Client-side filter states
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Cancellation modal state
  const [pendingCancelNo, setPendingCancelNo] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const data = await fetchMyAppointments(token);
        if (isMounted) {
          setAppointments(data);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (isMounted) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadAppointments();

    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  const requestCancel = (appointmentNo) => {
    setPendingCancelNo(appointmentNo);
  };

  const confirmCancel = async () => {
    if (!pendingCancelNo) return;

    const targetAppointment = appointments.find(
      (item) => item.appointmentNo === pendingCancelNo
    );
    if (!targetAppointment) {
      setPendingCancelNo(null);
      return;
    }

    setCancelling(true);
    try {
      const result = await cancelAppointmentById(targetAppointment._id, token);
      const updatedAppointment = result.data;

      // Update local state directly from the server response without re-fetching
      setAppointments((prev) =>
        prev.map((item) => (item._id === updatedAppointment._id ? updatedAppointment : item))
      );
      setToast({
        message: `Appointment ${pendingCancelNo} has been cancelled.`,
        type: 'success'
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const message = err.message || 'Unable to cancel appointment.';
      setError(message);
      setToast({ message, type: 'error' });
    } finally {
      setCancelling(false);
      setPendingCancelNo(null);
    }
  };

  // Real overview metrics derived directly from fetched appointments
  const totalCount = appointments.length;
  const upcomingCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  // Combine status, visit type, and search query on already-fetched appointments
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
    const matchesVisitType = visitTypeFilter === 'All' || a.visitType === visitTypeFilter;
    const matchesSearch =
      !normalizedQuery ||
      a.appointmentNo?.toLowerCase().includes(normalizedQuery) ||
      a.doctorId?.name?.toLowerCase().includes(normalizedQuery) ||
      a.doctorId?.specialization?.toLowerCase().includes(normalizedQuery);

    return matchesStatus && matchesVisitType && matchesSearch;
  });

  return (
    <section className="page-enter">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Welcome Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Calendar size={14} />
            <span>{getFormattedToday()}</span>
          </div>
          <h1>Welcome back, {user?.name || 'Patient'}</h1>
          <p className="page-subtitle">
            Manage upcoming clinic consultations, filter visit history, and book new time slots.
          </p>
        </div>

        <div className="header-actions">
          <Link to="/book" className="btn btn-primary btn-lg">
            <CalendarPlus size={17} />
            <span>Book Appointment</span>
          </Link>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card stagger-item" style={{ '--stagger-index': 0 }}>
          <div>
            <div className="kpi-label">Total Appointments</div>
            <div className="kpi-value tabular">{totalCount}</div>
          </div>
          <span className="kpi-icon blue">
            <CalendarCheck size={20} />
          </span>
        </div>

        <div className="kpi-card stagger-item" style={{ '--stagger-index': 1 }}>
          <div>
            <div className="kpi-label">Upcoming / Active</div>
            <div className="kpi-value tabular">{upcomingCount}</div>
          </div>
          <span className="kpi-icon teal">
            <Clock size={20} />
          </span>
        </div>

        <div className="kpi-card stagger-item" style={{ '--stagger-index': 2 }}>
          <div>
            <div className="kpi-label">Completed</div>
            <div className="kpi-value tabular">{completedCount}</div>
          </div>
          <span className="kpi-icon green">
            <CheckCircle2 size={20} />
          </span>
        </div>

        <div className="kpi-card stagger-item" style={{ '--stagger-index': 3 }}>
          <div>
            <div className="kpi-label">Cancelled</div>
            <div className="kpi-value tabular">{cancelledCount}</div>
          </div>
          <span className="kpi-icon red">
            <XCircle size={20} />
          </span>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="quick-actions-bar">
        <span className="quick-actions-label">Quick Actions</span>
        <div className="quick-actions-buttons">
          <Link to="/book" className="btn btn-secondary btn-sm">
            <Stethoscope size={14} />
            <span>Browse Doctors</span>
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setStatusFilter('booked');
              setVisitTypeFilter('All');
              setSearchQuery('');
            }}
          >
            <Clock size={14} />
            <span>Show Booked Only</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setStatusFilter('All');
              setVisitTypeFilter('All');
              setSearchQuery('');
            }}
          >
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="filter-bar">
        <div className="filter-field search-field">
          <label htmlFor="appt-search">Search Doctor or ID</label>
          <div className="input-wrapper">
            <span className="input-icon">
              <Search size={15} />
            </span>
            <input
              id="appt-search"
              type="text"
              className="input-field has-left-icon"
              placeholder="Search by doctor name, specialization, or MS..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-field">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="visit-type-filter">Visit Type</label>
          <select
            id="visit-type-filter"
            className="input-field"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-count tabular">
          Showing <strong>{filteredAppointments.length}</strong> of{' '}
          <strong>{appointments.length}</strong>
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="appointments-grid" aria-label="Loading appointments">
          {[1, 2, 3].map((item) => (
            <div key={item} className="skeleton-card">
              <div className="skeleton skeleton-line w-40" />
              <div className="skeleton skeleton-line w-65" />
              <div className="skeleton skeleton-line w-85" />
              <div className="skeleton skeleton-line w-40" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Empty States */}
      {!loading && !error && appointments.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <CalendarPlus size={26} />
          </div>
          <h3>No appointments scheduled yet</h3>
          <p>Book your first in-person or video consultation with one of our specialists.</p>
          <Link to="/book" className="btn btn-primary">
            <CalendarPlus size={16} />
            <span>Book Your First Appointment</span>
          </Link>
        </div>
      )}

      {!loading && !error && appointments.length > 0 && filteredAppointments.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Search size={24} />
          </div>
          <h3>No matching appointments</h3>
          <p>Try clearing your search term or selecting "All" in the filters above.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setStatusFilter('All');
              setVisitTypeFilter('All');
              setSearchQuery('');
            }}
          >
            Clear All Filters
          </button>
        </div>
      )}

      {/* Appointments Grid */}
      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="appointments-grid">
          {filteredAppointments.map((appt, index) => (
            <div
              key={appt._id}
              className="stagger-item"
              style={{ '--stagger-index': Math.min(index, 8) }}
            >
              <AppointmentCard
                appointmentNo={appt.appointmentNo}
                doctorName={appt.doctorId?.name || 'Unknown Doctor'}
                specialization={appt.doctorId?.specialization || ''}
                date={appt.date}
                timeSlot={appt.timeSlot}
                visitType={appt.visitType}
                status={appt.status}
                fee={appt.fee}
                onCancel={requestCancel}
              />
            </div>
          ))}
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {pendingCancelNo && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cancel-modal-title">
          <div className="modal-card">
            <h3 id="cancel-modal-title">Cancel Appointment?</h3>
            <p>
              Are you sure you want to cancel appointment{' '}
              <strong className="tabular">{pendingCancelNo}</strong>? This frees up the slot for
              other patients.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={cancelling}
                onClick={() => setPendingCancelNo(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={cancelling}
                onClick={confirmCancel}
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
