import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Reads `EXPO_PUBLIC_API_URL` from `frontend/.env` (Expo inlines this at bundle
// time). Override without editing source: copy `.env.example` to `.env`, set
// `EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:5000`, then `npx expo start -c`
// and reload the app on the phone. `localhost` won't reach the host machine
// from a physical device.
export const API_URL =
  (process.env.EXPO_PUBLIC_API_URL as string | undefined) ?? "http://192.168.1.4:5000";

let onUnauthorized: (() => void | Promise<void>) | null = null;

export const setUnauthorizedHandler = (
  handler: (() => void | Promise<void>) | null,
) => {
  onUnauthorized = handler;
};

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (onUnauthorized) {
        onUnauthorized();
      } else {
        AsyncStorage.removeItem("token");
      }
    }
    return Promise.reject(error);
  },
);

export const authService = {
  register: async (
    email: string,
    name: string,
    password: string,
    role: "owner" | "tenant",
  ) => {
    const response = await api.post("/auth/register", {
      email,
      name,
      password,
      role,
    });
    return response.data;
  },
  login: async (email: string, password: string) => {
    const response = await api.post("/auth/login", { email, password });
    return response.data;
  },
  getProfile: async () => {
    const response = await api.get("/auth/profile");
    return response.data;
  },
  updatePreferences: async (preferences: any) => {
    const response = await api.put("/auth/preferences", preferences);
    return response.data;
  },
  getPreferences: async () => {
    const response = await api.get("/auth/preferences");
    return response.data;
  },
};

export const propertyService = {
  search: async (filters: any) => {
    const response = await api.get("/properties/search", { params: filters });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/properties/${id}`);
    return response.data;
  },
  getOwnerProperties: async () => {
    const response = await api.get("/properties/owner/list");
    return response.data;
  },
  create: async (property: any) => {
    const response = await api.post("/properties", property);
    return response.data;
  },
  update: async (id: string, property: any) => {
    const response = await api.put(`/properties/${id}`, property);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/properties/${id}`);
    return response.data;
  },
  createRoom: async (room: any) => {
    const response = await api.post("/properties/rooms", room);
    return response.data;
  },
  updateRoom: async (id: string, room: any) => {
    const response = await api.put(`/properties/rooms/${id}`, room);
    return response.data;
  },
  createFlat: async (flat: any) => {
    const response = await api.post("/properties/flats", flat);
    return response.data;
  },
  updateFlat: async (id: string, flat: any) => {
    const response = await api.put(`/properties/flats/${id}`, flat);
    return response.data;
  },
  uploadImages: async (images: { data: string; mimeType: string }[]) => {
    const response = await api.post("/properties/upload", { images });
    return response.data;
  },
  nearby: async (latitude: number, longitude: number, radius: number) => {
    const response = await api.get("/properties/nearby", {
      params: { latitude, longitude, radius },
    });
    return response.data;
  },
};

export const requestService = {
  create: async (propertyId: string) => {
    const response = await api.post("/requests", { property_id: propertyId });
    return response.data;
  },
  getOwnerRequests: async () => {
    const response = await api.get("/requests/owner");
    return response.data;
  },
  getTenantRequests: async () => {
    const response = await api.get("/requests/tenant");
    return response.data;
  },
  updateStatus: async (id: string, status: string, meetingTime?: string) => {
    const response = await api.put(`/requests/${id}`, {
      status,
      meeting_time: meetingTime,
    });
    return response.data;
  },
  completePayment: async (id: string) => {
    const response = await api.post(`/requests/${id}/payment`);
    return response.data;
  },
};

export const recommendationService = {
  getRecommendations: async () => {
    const response = await api.get("/recommendations");
    return response.data;
  },
};

export const notificationService = {
  getAll: async () => {
    const response = await api.get("/notifications");
    return response.data;
  },
  getUnreadCount: async () => {
    const response = await api.get("/notifications/unread");
    return response.data;
  },
  markAsRead: async (id: string) => {
    const response = await api.put(`/notifications/${id}/read`);
    return response.data;
  },
  markAllAsRead: async () => {
    const response = await api.put("/notifications/read-all");
    return response.data;
  },
};

export const locationService = {
  search: async (q: string, limit = 5) => {
    const response = await api.get("/locations/search", { params: { q, limit } });
    return response.data;
  },
  reverse: async (latitude: number, longitude: number) => {
    const response = await api.get("/locations/reverse", { params: { latitude, longitude } });
    return response.data;
  },
};

export default api;
