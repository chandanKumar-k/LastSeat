const API = "http://127.0.0.1:8001";

export type EventItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  total_seats: number;
  available_seats: number;
  starts_at: string | null;
};

export type Booking = {
  id: string;
  event_id: string;
  status: string;
  expires_at: string | null;
  created_at: string;
  seat_number: number;
  event_title: string | null;
};

export type Auth = {
  access_token: string;
  user_id: string;
  name: string;
  is_admin: boolean;
};

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: response.statusText })) as {
      detail?: unknown;
    };
    const detail = body.detail;
    let message = "Request failed";
    if (typeof detail === "string") {
      message = detail;
    } else if (Array.isArray(detail)) {
      message = detail
        .map((item) => {
          if (typeof item === "object" && item !== null && "msg" in item) {
            return String(item.msg);
          }
          return JSON.stringify(item);
        })
        .join(", ");
    } else if (typeof detail === "object" && detail !== null && "msg" in detail) {
      message = String(detail.msg);
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const authApi = {
  register: (payload: { email: string; password: string; name: string }) =>
    api<Auth>("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    api<Auth>("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
};

export const eventsApi = {
  list: () => api<EventItem[]>("/api/events"),
  create: (payload: Omit<EventItem, "id" | "available_seats">, token: string) =>
    api<EventItem>("/api/events", { method: "POST", body: JSON.stringify(payload) }, token),
  delete: (event_id: string, password: string, token: string) =>
    api<{ deleted: boolean }>("/api/events/" + event_id, {
      method: "DELETE",
      body: JSON.stringify({ password }),
    }, token),
  occupiedSeats: (event_id: string) =>
    api<{ occupied_seats: number[] }>(`/api/events/${event_id}/seats`),
};

export const bookingApi = {
  reserve: (event_id: string, seat_numbers: number[], idempotency_key: string, token: string) =>
    api<Booking[]>("/api/bookings", {
      method: "POST",
      body: JSON.stringify({ event_id, seat_numbers, idempotency_key }),
    }, token),
  history: (token: string) => api<Booking[]>("/api/bookings/history", {}, token),
  cancel: (id: string, token: string) =>
    api<Booking>(`/api/bookings/${id}/cancel`, { method: "POST" }, token),
};

export type AgentResponse = {
  reply: string;
  action: "navigate" | null;
  target: "seats" | "bookings" | "admin" | "forecast" | "simulator" | null;
  source: string;
};

export const agentApi = {
  chat: (message: string, token?: string) =>
    api<AgentResponse>("/api/agent/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    }, token),
};

export const simulatorApi = {
  run: (payload: { event_id: string; concurrency: number; mode: "safe" | "unsafe"; replay: boolean }) =>
    api<SimulationResult>("/api/simulator/run", { method: "POST", body: JSON.stringify(payload) }),
};

export type SimulationResult = {
  mode: string;
  concurrency: number;
  duration_seconds: number;
  throughput_rps: number;
  average_latency_ms: number;
  p95_latency_ms: number;
  successful: number;
  rejected: number;
  database_conflicts: number;
  error_rate: number;
  duplicate_bookings: number;
  available_seats: number;
  replay: Array<{ result: string; latency_ms: number; reason?: string }>;
};

