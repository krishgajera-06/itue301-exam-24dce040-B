const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/**
 * Helper to parse JSON safely and attach HTTP status to thrown errors.
 */
async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  let data = null;

  try {
    data = await response.json();
  } catch {
    data = { success: false, message: 'Unexpected server response.' };
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return { data, response };
}

export async function loginUser(email, password) {
  const { data } = await requestJson(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return data;
}

export async function registerUser({ name, email, password, phone }) {
  const { data } = await requestJson(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, phone })
  });
  return data;
}

export async function fetchDoctors() {
  const { data, response } = await requestJson(`${API_BASE_URL}/doctors`);
  return {
    doctors: data.data || [],
    cacheStatus: response.headers.get('X-Cache') || 'N/A'
  };
}

export async function toggleDoctorAvailability(doctorId, token) {
  const { data } = await requestJson(`${API_BASE_URL}/doctors/${doctorId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  return data;
}

export async function bookAppointment(payload, token) {
  const { data } = await requestJson(`${API_BASE_URL}/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  return data;
}

export async function fetchMyAppointments(token) {
  const { data } = await requestJson(`${API_BASE_URL}/appointments/my`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  return data.data || [];
}

export async function cancelAppointmentById(appointmentId, token) {
  const { data } = await requestJson(`${API_BASE_URL}/appointments/${appointmentId}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  return data;
}

export async function fetchAllAppointments(token) {
  const { data } = await requestJson(`${API_BASE_URL}/appointments`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
  return data.data || [];
}

export async function updateAppointmentStatus(appointmentId, status, token) {
  const { data } = await requestJson(`${API_BASE_URL}/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  return data;
}
