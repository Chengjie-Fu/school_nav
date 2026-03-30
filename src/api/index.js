const API_BASE_URL = 'http://localhost:3000/api';

export const attractionAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/attractions`);
    return response.json();
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/attractions/${id}`);
    return response.json();
  },

  create: async (formData) => {
    const response = await fetch(`${API_BASE_URL}/attractions`, {
      method: 'POST',
      body: formData
    });
    return response.json();
  },

  update: async (id, formData) => {
    const response = await fetch(`${API_BASE_URL}/attractions/${id}`, {
      method: 'PUT',
      body: formData
    });
    return response.json();
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/attractions/${id}`, {
      method: 'DELETE'
    });
    return response.json();
  }
};

export const recommendationAPI = {
  getNearby: async (latitude, longitude, limit = 5) => {
    const response = await fetch(
      `${API_BASE_URL}/recommendations/nearby?latitude=${latitude}&longitude=${longitude}&limit=${limit}`
    );
    return response.json();
  }
};

export const dormitoryAPI = {
  getOptions: async () => {
    const response = await fetch(`${API_BASE_URL}/dormitories/options`);
    return response.json();
  },

  search: async (keyword = '', limit = 10) => {
    const query = new URLSearchParams();
    if (keyword.trim()) {
      query.set('keyword', keyword.trim());
    }
    if (limit > 0) {
      query.set('limit', String(limit));
    }

    const suffix = query.toString() ? `?${query.toString()}` : '';
    const response = await fetch(`${API_BASE_URL}/dormitories${suffix}`);
    return response.json();
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/dormitories/${id}`);
    return response.json();
  },

  create: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/dormitories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return response.json();
  },

  update: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/dormitories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return response.json();
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/dormitories/${id}`, {
      method: 'DELETE'
    });
    return response.json();
  }
};

export const parkingAPI = {
  getOptions: async () => {
    const response = await fetch(`${API_BASE_URL}/parking/options`);
    return response.json();
  },

  getAll: async (keyword = '') => {
    const params = keyword ? `?keyword=${encodeURIComponent(keyword)}` : '';
    const response = await fetch(`${API_BASE_URL}/parking${params}`);
    return response.json();
  },

  getNearby: async (latitude, longitude, limit = 5) => {
    const response = await fetch(
      `${API_BASE_URL}/parking/nearby?latitude=${latitude}&longitude=${longitude}&limit=${limit}`
    );
    return response.json();
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/parking/${id}`);
    return response.json();
  },

  create: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/parking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return response.json();
  },

  update: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/parking/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return response.json();
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/parking/${id}`, {
      method: 'DELETE'
    });
    return response.json();
  }
};

export const voiceAPI = {
  speechToText: async (audioFile) => {
    const formData = new FormData();
    formData.append('audio', audioFile, 'recording.wav');

    const response = await fetch(`${API_BASE_URL}/voice/speech-to-text`, {
      method: 'POST',
      body: formData
    });
    return response.json();
  },

  textToSpeech: async (text, voice = 'default') => {
    const response = await fetch(`${API_BASE_URL}/voice/text-to-speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice })
    });
    return response.json();
  },

  chat: async (message, context = []) => {
    const response = await fetch(`${API_BASE_URL}/voice/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context })
    });
    return response.json();
  }
};

export const adminAPI = {
  login: async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return response.json();
  },

  getStats: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/stats`);
    return response.json();
  }
};

export const virtualGuideAPI = {
  getNearbyGuides: async (latitude, longitude, maxDistance = 100) => {
    const response = await fetch(
      `${API_BASE_URL}/virtual-guide/nearby?latitude=${latitude}&longitude=${longitude}&maxDistance=${maxDistance}`
    );
    return response.json();
  },

  triggerGuide: async (attractionId, latitude = null, longitude = null) => {
    const body = {};
    if (latitude !== null && longitude !== null) {
      body.latitude = latitude;
      body.longitude = longitude;
    }

    const response = await fetch(`${API_BASE_URL}/virtual-guide/trigger/${attractionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return response.json();
  },

  getCharacters: async () => {
    const response = await fetch(`${API_BASE_URL}/virtual-guide/characters`);
    return response.json();
  },

  updateGuide: async (attractionId, guideData) => {
    const response = await fetch(`${API_BASE_URL}/virtual-guide/${attractionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(guideData)
    });
    return response.json();
  }
};
