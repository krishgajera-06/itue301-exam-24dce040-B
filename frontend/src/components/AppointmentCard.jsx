import React from 'react';
import { Calendar, Clock, Hash, IndianRupee, MapPin, Video, XCircle } from 'lucide-react';

// Colour-map object for appointment status badges
const STATUS_COLORS = {
  booked: {
    backgroundColor: '#eaf2ff',
    color: '#1d4ed8',
    borderColor: '#bfdbfe',
    accent: '#2563eb'
  },
  'checked-in': {
    backgroundColor: '#f3e8ff',
    color: '#7e22ce',
    borderColor: '#e9d5ff',
    accent: '#7e22ce'
  },
  'in-consultation': {
    backgroundColor: '#e6f7f4',
    color: '#0f766e',
    borderColor: '#99f6e4',
    accent: '#0d9488'
  },
  completed: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#bbf7d0',
    accent: '#16a34a'
  },
  cancelled: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    borderColor: '#fecaca',
    accent: '#dc2626'
  }
};

/**
 * Formats an ISO date or Date string as DD/MM/YYYY using UTC date components.
 */
function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return '-';
  const dateObj = new Date(dateInput);
  if (Number.isNaN(dateObj.getTime())) return '-';

  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const year = dateObj.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Presentational appointment card.
 * Receives appointment details and an onCancel callback; makes zero API requests.
 */
function AppointmentCard({
  appointmentNo,
  doctorName,
  specialization,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  const statusStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;
  const isVideo = visitType === 'video';
  const canCancel = status === 'booked';

  return (
    <article
      className="appointment-card"
      style={{ borderTop: `3px solid ${statusStyle.accent}` }}
    >
      <div className="appt-card-top">
        <div>
          <span className="appt-no-badge tabular">
            <Hash size={12} />
            {appointmentNo}
          </span>
          <h3 className="appt-doctor-name">{doctorName}</h3>
          {specialization && <p className="appt-doctor-spec">{specialization}</p>}
        </div>

        <div className="appt-badges">
          {isVideo && (
            <span className="video-tag">
              <Video size={11} />
              VIDEO
            </span>
          )}
          <span
            className="status-pill"
            style={{
              backgroundColor: statusStyle.backgroundColor,
              color: statusStyle.color,
              borderColor: statusStyle.borderColor
            }}
          >
            <span className="status-dot" />
            {status}
          </span>
        </div>
      </div>

      <div className="appt-meta-grid">
        <div className="appt-meta-cell">
          <span className="appt-meta-label">
            <Calendar size={13} />
            Date
          </span>
          <span className="appt-meta-value tabular">{formatDateDDMMYYYY(date)}</span>
        </div>

        <div className="appt-meta-cell">
          <span className="appt-meta-label">
            <Clock size={13} />
            Time Slot
          </span>
          <span className="appt-meta-value tabular">{timeSlot}</span>
        </div>

        <div className="appt-meta-cell">
          <span className="appt-meta-label">
            {isVideo ? <Video size={13} /> : <MapPin size={13} />}
            Visit Type
          </span>
          <span className="appt-meta-value" style={{ textTransform: 'capitalize' }}>
            {visitType}
          </span>
        </div>

        <div className="appt-meta-cell">
          <span className="appt-meta-label">
            <IndianRupee size={13} />
            Consultation Fee
          </span>
          <span className="appt-meta-value appt-fee tabular">₹{fee}</span>
        </div>
      </div>

      {canCancel && typeof onCancel === 'function' && (
        <div className="appt-card-footer">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            <XCircle size={15} />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
