// utils/api.js
// Utilitas permintaan HTTP ke backend Express dengan header Authorization: Bearer

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');
const TOKEN_KEY = 'vh_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: data?.message || 'Permintaan ke server gagal diproses.',
        data: data?.data || null,
      };
    }

    return {
      ok: true,
      status: response.status,
      message: data?.message || 'Berhasil',
      data: data?.data ?? data,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'Tidak dapat terhubung ke server backend. Pastikan server API berjalan.',
      data: null,
    };
  }
}

export function loginRequest(email, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerRequest(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getMeRequest() {
  return apiRequest('/api/auth/me', {
    method: 'GET',
  });
}

export function getCoordinatorDashboardRequest(eventId = 'Semua') {
  const query =
    eventId && eventId !== 'Semua'
      ? `?eventId=${encodeURIComponent(eventId)}`
      : '';
  return apiRequest(`/api/coordinator/dashboard${query}`, {
    method: 'GET',
  });
}

export function getCoordinatorEventsRequest({ search = '', status = 'Semua' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'Semua') params.set('status', status);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/events${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function getCoordinatorEventDetailRequest(eventId) {
  return apiRequest(`/api/coordinator/events/${encodeURIComponent(eventId)}`, {
    method: 'GET',
  });
}

export function createCoordinatorEventRequest(payload) {
  return apiRequest('/api/coordinator/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCoordinatorEventRequest(eventId, payload) {
  return apiRequest(`/api/coordinator/events/${encodeURIComponent(eventId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateCoordinatorEventStatusRequest(eventId, status) {
  return apiRequest(`/api/coordinator/events/${encodeURIComponent(eventId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function deleteCoordinatorEventRequest(eventId) {
  return apiRequest(`/api/coordinator/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
  });
}

export function getCoordinatorRegistrationsRequest({
  search = '',
  eventId = 'Semua',
  status = 'Semua',
  sort = 'desc',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (eventId && eventId !== 'Semua') params.set('eventId', String(eventId));
  if (status && status !== 'Semua') params.set('status', status);
  if (sort) params.set('sort', sort);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/registrations${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function getCoordinatorRegistrationDetailRequest(registrationId) {
  return apiRequest(`/api/coordinator/registrations/${encodeURIComponent(registrationId)}`, {
    method: 'GET',
  });
}

export function updateRegistrationAdministrationRequest(registrationId, payload) {
  return apiRequest(
    `/api/coordinator/registrations/${encodeURIComponent(registrationId)}/administration`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

export function getCoordinatorInterviewsRequest({
  search = '',
  eventId = 'Semua',
  status = 'Semua',
  date = '',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (eventId && eventId !== 'Semua') params.set('eventId', String(eventId));
  if (status && status !== 'Semua') params.set('status', status);
  if (date) params.set('date', date);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/interviews${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function createCoordinatorInterviewRequest(payload) {
  return apiRequest('/api/coordinator/interviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCoordinatorInterviewRequest(scheduleId, payload) {
  return apiRequest(`/api/coordinator/interviews/${encodeURIComponent(scheduleId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateCoordinatorInterviewStatusRequest(scheduleId, payload) {
  return apiRequest(`/api/coordinator/interviews/${encodeURIComponent(scheduleId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteCoordinatorInterviewRequest(scheduleId) {
  return apiRequest(`/api/coordinator/interviews/${encodeURIComponent(scheduleId)}`, {
    method: 'DELETE',
  });
}

export function saveCoordinatorInterviewAssessmentRequest(scheduleId, payload) {
  return apiRequest(`/api/coordinator/interviews/${encodeURIComponent(scheduleId)}/assessment`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function getCoordinatorVolunteersRequest({ search = '', skill = 'Semua' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (skill && skill !== 'Semua') params.set('skill', skill);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/volunteers${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function updateCoordinatorProfileRequest(payload) {
  return apiRequest('/api/coordinator/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function getCoordinatorAnnouncementsRequest({
  search = '',
  eventId = 'Semua',
  published = 'Semua',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (eventId && eventId !== 'Semua') params.set('eventId', String(eventId));
  if (published && published !== 'Semua') params.set('published', published);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/announcements${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function saveRegistrationFinalDecisionRequest(registrationId, payload) {
  return apiRequest(
    `/api/coordinator/registrations/${encodeURIComponent(registrationId)}/final-decision`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

export function publishCoordinatorAnnouncementsRequest(payload) {
  return apiRequest('/api/coordinator/announcements/publish', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function getCoordinatorReportsRequest({
  eventId = 'Semua',
  eventStatus = 'Semua',
} = {}) {
  const params = new URLSearchParams();
  if (eventId && eventId !== 'Semua') params.set('eventId', String(eventId));
  if (eventStatus && eventStatus !== 'Semua') params.set('eventStatus', eventStatus);
  const qs = params.toString();
  return apiRequest(`/api/coordinator/reports${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

// === PUBLIC EVENTS & VOLUNTEER ENDPOINTS ===

export function getPublicEventsRequest({
  search = '',
  status = 'Semua',
  lokasi = 'Semua',
  sort = 'terbaru',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'Semua') params.set('status', status);
  if (lokasi && lokasi !== 'Semua') params.set('lokasi', lokasi);
  if (sort) params.set('sort', sort);
  const qs = params.toString();
  return apiRequest(`/api/events${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function getPublicEventDetailRequest(eventId) {
  return apiRequest(`/api/events/${encodeURIComponent(eventId)}`, {
    method: 'GET',
  });
}

export function getVolunteerDashboardRequest() {
  return apiRequest('/api/volunteer/dashboard', {
    method: 'GET',
  });
}

export function getVolunteerRegistrationsRequest({
  search = '',
  status = 'Semua',
  sort = 'desc',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'Semua') params.set('status', status);
  if (sort) params.set('sort', sort);
  const qs = params.toString();
  return apiRequest(`/api/volunteer/registrations${qs ? `?${qs}` : ''}`, {
    method: 'GET',
  });
}

export function createVolunteerRegistrationRequest(payload) {
  return apiRequest('/api/volunteer/registrations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getVolunteerHistoryRequest() {
  return apiRequest('/api/volunteer/history', {
    method: 'GET',
  });
}

export function updateVolunteerProfileRequest(payload) {
  return apiRequest('/api/volunteer/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
