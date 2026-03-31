const API_BASE_URL = 'http://localhost:3000/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  return response.json();
}

export function getAssetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `http://localhost:3000${path}`;
}

export const attractionAPI = {
  getAll: () => requestJson('/attractions'),
  getById: (id) => requestJson(`/attractions/${id}`)
};

export const recommendationAPI = {
  getNearby: (latitude, longitude, limit = 5) =>
    requestJson(
      `/recommendations/nearby?latitude=${latitude}&longitude=${longitude}&limit=${limit}`
    )
};

export const commentAPI = {
  getList: async ({ attractionId = '', limit = 20 } = {}) => {
    const query = new URLSearchParams();
    if (attractionId) {
      query.set('attractionId', attractionId);
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const suffix = query.toString() ? `?${query.toString()}` : '';
    return requestJson(`/comments${suffix}`);
  },
  create: (formData) =>
    requestJson('/comments', {
      method: 'POST',
      body: formData
    })
};

export const servicesAPI = {
  getQuickAccess: () => requestJson('/services/quick-access'),
  search: async ({ keyword = '', type = 'all', limit = 8 } = {}) => {
    const query = new URLSearchParams();
    if (keyword.trim()) {
      query.set('keyword', keyword.trim());
    }
    if (type) {
      query.set('type', type);
    }
    if (limit) {
      query.set('limit', String(limit));
    }

    const suffix = query.toString() ? `?${query.toString()}` : '';
    return requestJson(`/services/search${suffix}`);
  }
};

export const voiceAPI = {
  chat: ({ message, context = [], systemPrompt = '' }) =>
    requestJson('/voice/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        context,
        systemPrompt
      })
    })
};

export const virtualGuideAPI = {
  getNearbyGuides: (latitude, longitude, maxDistance = 240) =>
    requestJson(
      `/virtual-guide/nearby?latitude=${latitude}&longitude=${longitude}&maxDistance=${maxDistance}`
    ),
  triggerGuide: (attractionId, latitude = null, longitude = null) => {
    const body = {};
    if (latitude !== null && longitude !== null) {
      body.latitude = latitude;
      body.longitude = longitude;
    }

    return requestJson(`/virtual-guide/trigger/${attractionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }
};
