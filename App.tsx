import { FormEvent, useEffect, useState } from "react";
import {
  Auth,
  AgentResponse,
  Booking,
  EventItem,
  SimulationResult,
  authApi,
  agentApi,
  bookingApi,
  eventsApi,
  simulatorApi,
} from "./api";

type Page = "overview" | "seats" | "bookings" | "simulator" | "forecast" | "admin";

const formatNumber = (value: number) => new Intl.NumberFormat("en-IN").format(value);

function Metric({
  label,
  value,
  hint,
  tooltip,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  tooltip?: string;
  onClick?: () => void;
}) {
  return (
    <article
      className={`metric${onClick ? " clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) onClick();
      }}
    >
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <small>{hint}</small>
      {tooltip && <div className="metric-tooltip">{tooltip}</div>}
    </article>
  );
}

function App() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [page, setPage] = useState<Page>("overview");
  const [auth, setAuth] = useState<Auth | null>(() => {
    const saved = localStorage.getItem("lastseat-auth");
    return saved ? JSON.parse(saved) : null;
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [history, setHistory] = useState<Booking[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [notice, setNotice] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [activity, setActivity] = useState<string[]>(["System ready"]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    eventsApi.list().then(setEvents).catch(() => setNotice("Backend unavailable. Start FastAPI and PostgreSQL."));
  }, []);

  useEffect(() => {
    if (page === "seats") {
      eventsApi.list().then(setEvents).catch(() => undefined);
    }
  }, [page]);

  useEffect(() => {
    if (selectedEvent) {
      const latest = events.find((event) => event.id === selectedEvent.id);
      if (latest) setSelectedEvent(latest);
    }
  }, [events, selectedEvent]);

  useEffect(() => {
    if (auth) {
      bookingApi.history(auth.access_token).then(setHistory).catch((error) => {
        if (error instanceof Error && error.message.includes("Invalid or expired token")) {
          setAuth(null);
          localStorage.removeItem("lastseat-auth");
        }
      });
    }
  }, [auth]);

  useEffect(() => {
    const socket = new WebSocket("ws://127.0.0.1:8001/ws");
    socket.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      setActivity((items) => [payload.type === "booking" ? "Live booking received" : "Seat released", ...items].slice(0, 8));
      eventsApi.list().then(setEvents).catch(() => undefined);
    };
    return () => socket.close();
  }, []);

  const saveAuth = (value: Auth) => {
    setAuth(value);
    localStorage.setItem("lastseat-auth", JSON.stringify(value));
  };

  const reserve = async () => {
    if (!auth || !selectedEvent) {
      setNotice("Sign in and select an event.");
      return;
    }
    setLoading(true);
    try {
      await bookingApi.reserve(
        selectedEvent.id,
        selectedSeats,
        `ui-seats-${crypto.randomUUID()}`,
        auth.access_token,
      );
      setNotice(
        `${selectedSeats.length} seat${selectedSeats.length === 1 ? "" : "s"} reserved until you cancel.`,
      );
      setHistory(await bookingApi.history(auth.access_token));
      setEvents(await eventsApi.list());
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Booking failed");
      if (error instanceof Error && error.message.includes("Invalid or expired token")) {
        setAuth(null);
        localStorage.removeItem("lastseat-auth");
      }
    } finally {
      setLoading(false);
    }
  };

  const cancel = async (id: string) => {
    if (!auth) return;
    setLoading(true);
    try {
      await bookingApi.cancel(id, auth.access_token);
      setHistory(await bookingApi.history(auth.access_token));
      setEvents(await eventsApi.list());
      setNotice("Booking cancelled.");
    } finally {
      setLoading(false);
    }
  };

  const navItems: Array<{ id: Page; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "seats", label: "Seat selection" },
    { id: "bookings", label: "My bookings" },
    { id: "simulator", label: "Concurrency lab" },
    { id: "forecast", label: "Demand forecast" },
    { id: "admin", label: "Admin" },
  ];

  return (
    <div className="app-shell">
      <aside>
        <div className="brand"><span>LS</span><div><b>LastSeat</b><small>Booking engine</small></div></div>
        <nav>
          {navItems.map((item) => (
            <button className={page === item.id ? "active" : ""} onClick={() => setPage(item.id)} key={item.id}>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="status-dot" /> PostgreSQL + Redis
        </div>
      </aside>
      <main>
        <header>
          <div>
            <span className="eyebrow">REAL-TIME OPERATIONS</span>
            <h1>{navItems.find((item) => item.id === page)?.label}</h1>
          </div>
          <div className="header-actions">
            <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            {auth ? (
              <button className="profile" onClick={() => { setAuth(null); localStorage.removeItem("lastseat-auth"); }}>
                {auth.name}<small>Sign out</small>
              </button>
            ) : (
              <AuthPanel saveAuth={saveAuth} />
            )}
          </div>
        </header>
        {notice && <div className="notice" onClick={() => setNotice("")}>{notice}</div>}
        {page === "overview" && (
          <Overview
            events={events}
            history={history}
            activity={activity}
            openSeats={() => setPage("seats")}
            openBookings={() => setPage("bookings")}
          />
        )}
        {page === "seats" && (
          <Seats
            events={events}
            selectedEvent={selectedEvent}
            setSelectedEvent={setSelectedEvent}
            selectedSeats={selectedSeats}
            setSelectedSeats={setSelectedSeats}
            reserve={reserve}
            loading={loading}
          />
        )}
        {page === "bookings" && (
          <MyBookings history={history} cancel={cancel} loading={loading} />
        )}
        {page === "simulator" && <Simulator events={events} />}
        {page === "forecast" && <Forecast />}
        {page === "admin" && auth?.is_admin ? (
          <Admin
            events={events}
            onChanged={() => eventsApi.list().then(setEvents)}
          />
        ) : (
          <div className="empty">Admin access requires a seeded administrator account.</div>
        )}
      </main>
      <AgentWidget
        token={auth?.access_token}
        onNavigate={(target) => setPage(target)}
      />
    </div>
  );
}

function AuthPanel({ saveAuth }: { saveAuth: (auth: Auth) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = mode === "login"
        ? await authApi.login({ email, password })
        : await authApi.register({ email, password, name });
      saveAuth(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    }
  };
  return (
    <form className="auth-pop" onSubmit={submit}>
      <input aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      {mode === "register" && <input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />}
      <input aria-label="Password" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button>{mode === "login" ? "Sign in" : "Create account"}</button>
      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Register" : "Sign in"}
      </button>
      {error && <small>{error}</small>}
    </form>
  );
}

function Overview({ events, history, activity, openSeats, openBookings }: {
  events: EventItem[];
  history: Booking[];
  activity: string[];
  openSeats: () => void;
  openBookings: () => void;
}) {
  const available = events.reduce((sum, event) => sum + event.available_seats, 0);
  return (
    <div className="page">
      <section className="metrics-grid">
        <Metric label="Live events" value={String(events.length)} hint="From database" tooltip="Current event count loaded from the booking database." />
        <Metric
          label="Seats available"
          value={formatNumber(available)}
          hint="Tap to select seats"
          tooltip="Open seat selection to choose available seats."
          onClick={openSeats}
        />
        <Metric
          label="My bookings"
          value={String(history.length)}
          hint="Tap to view details"
          tooltip="Open event and seat details for your bookings."
          onClick={openBookings}
        />
        <Metric label="Engine status" value="Healthy" hint="API operational" tooltip="FastAPI is responding to requests." />
      </section>
      <section className="grid-2">
        <article className="panel">
          <div className="panel-head"><div><span>LIVE INVENTORY</span><h2>Seat availability</h2></div><button onClick={openSeats}>Book now</button></div>
          <div className="chart">
            {events.slice(0, 8).map((event) => (
              <div className="bar-row" key={event.id}>
                <span>{event.title.slice(0, 18)}</span>
                <div><i style={{ width: `${Math.max(4, event.available_seats / event.total_seats * 100)}%` }} /></div>
                <b>{event.available_seats}</b>
              </div>
            ))}
          </div>
        </article>
        <article className="panel">
          <div className="panel-head"><div><span>ACTIVITY</span><h2>Live event feed</h2></div><i className="live">LIVE</i></div>
          <div className="activity">{activity.map((item, index) => <p key={`${item}-${index}`}><b>{index + 1}</b>{item}</p>)}</div>
        </article>
      </section>
    </div>
  );
}

function Seats({ events, selectedEvent, setSelectedEvent, selectedSeats, setSelectedSeats, reserve, loading }: {
  events: EventItem[];
  selectedEvent: EventItem | null;
  setSelectedEvent: (event: EventItem) => void;
  selectedSeats: number[];
  setSelectedSeats: (
    seats: number[] | ((current: number[]) => number[]),
  ) => void;
  reserve: () => void;
  loading: boolean;
}) {
  const [occupiedSeats, setOccupiedSeats] = useState<number[]>([]);

  useEffect(() => {
    if (!selectedEvent) {
      setOccupiedSeats([]);
      return;
    }
    eventsApi.occupiedSeats(selectedEvent.id)
      .then((result) => {
        setOccupiedSeats(result.occupied_seats);
        setSelectedSeats((seats) =>
          seats.filter((seat) => !result.occupied_seats.includes(seat)),
        );
      })
      .catch(() => setOccupiedSeats([]));
  }, [selectedEvent, setSelectedSeats]);

  return (
    <div className="page">
      <section className="panel">
        <div className="panel-head"><div><span>INTERACTIVE MAP</span><h2>Choose an event and seat</h2></div></div>
        <div className="event-tabs">
          {events.map((event) => (
            <button
              className={selectedEvent?.id === event.id ? "active" : ""}
              key={event.id}
              onClick={() => {
                setSelectedEvent(event);
                setSelectedSeats([]);
              }}
            >
              <b>{event.title}</b><small>{event.available_seats} of {event.total_seats} available</small>
            </button>
          ))}
        </div>
        {selectedEvent ? (
          <div className="seat-layout">
            <div className="seat-grid">
              {Array.from({ length: selectedEvent.total_seats }, (_, i) => i + 1).map((seat) => (
                <button
                  key={seat}
                  disabled={
                    selectedEvent.available_seats === 0 ||
                    occupiedSeats.includes(seat)
                  }
                  className={selectedSeats.includes(seat) ? "selected" : ""}
                  onClick={() => {
                    setSelectedSeats(
                      selectedSeats.includes(seat)
                        ? selectedSeats.filter((value) => value !== seat)
                        : [...selectedSeats, seat].sort((a, b) => a - b),
                    );
                  }}
                >
                  {seat}
                </button>
              ))}
            </div>
            <div className="reservation">
              <span>SELECTED SEAT{selectedSeats.length === 1 ? "" : "S"}</span>
              <strong>{selectedSeats.length ? selectedSeats.join(", ") : "—"}</strong>
              <p>{selectedEvent.title}</p>
              <small>Reserved until you cancel it manually</small>
              <button
                className="primary"
                onClick={reserve}
                disabled={loading || selectedSeats.length === 0}
              >
                {loading ? "Booking…" : `Reserve ${selectedSeats.length || ""} seat${selectedSeats.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        ) : <div className="empty">Select an event to view available seats.</div>}
      </section>
    </div>
  );
}

function MyBookings({
  history,
  cancel,
  loading,
}: {
  history: Booking[];
  cancel: (id: string) => void;
  loading: boolean;
}) {
  return (
    <div className="page">
      <section className="panel">
        <div className="panel-head">
          <div><span>MY RESERVATIONS</span><h2>Event and seat details</h2></div>
        </div>
        {history.length ? (
          <div className="booking-list">
            {history.map((booking) => (
              <article key={booking.id} className="booking-card">
                <div>
                  <span>{booking.event_title || "Event"}</span>
                  <strong>Seat {booking.seat_number}</strong>
                  <small>
                    {booking.status === "reserved" ? "Reserved until cancelled" : booking.status}
                    {" · "}
                    {new Date(booking.created_at).toLocaleString()}
                  </small>
                </div>
                <button
                  className="danger"
                  disabled={loading}
                  onClick={() => cancel(booking.id)}
                >
                  Cancel reservation
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">No bookings yet. Select a seat to create one.</div>
        )}
      </section>
    </div>
  );
}

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  source?: string;
};

const AGENT_STORAGE_KEY = "lastseat-agent-state";
const INITIAL_AGENT_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "Hello! What can I help you with?",
  source: "local-rules",
};

function AgentWidget({
  token,
  onNavigate,
}: {
  token?: string;
  onNavigate: (target: Page) => void;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AGENT_STORAGE_KEY) || "{}");
      return Array.isArray(saved.messages) && saved.messages.length
        ? saved.messages
        : [INITIAL_AGENT_MESSAGE];
    } catch {
      return [INITIAL_AGENT_MESSAGE];
    }
  });
  const [input, setInput] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AGENT_STORAGE_KEY) || "{}");
      return typeof saved.draft === "string" ? saved.draft : "";
    } catch {
      return "";
    }
  });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    localStorage.setItem(
      AGENT_STORAGE_KEY,
      JSON.stringify({ messages, draft: input }),
    );
  }, [messages, input]);

  const send = async (text?: string) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    setMessages((current) => [...current, { role: "user", text: message }]);
    setInput("");
    setSending(true);
    try {
      const response: AgentResponse = await agentApi.chat(message, token);
      setMessages((current) => [
        ...current,
        { role: "assistant", text: response.reply, source: response.source },
      ]);
      if (response.action === "navigate" && response.target) {
        onNavigate(response.target);
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: error instanceof Error ? error.message : "The agent could not respond.",
          source: "error",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = () => {
    setMessages([INITIAL_AGENT_MESSAGE]);
    setInput("");
    localStorage.removeItem(AGENT_STORAGE_KEY);
  };

  return (
    <div
      className={`agent-widget${open ? " open" : ""}`}
      onMouseDown={(event) => {
        if (open && event.target === event.currentTarget) setOpen(false);
      }}
    >
      {open && (
        <section className="agent-popover" aria-label="LastSeat live AI agent">
          <div className="agent-widget-head">
            <div className="agent-title">
              <span className="agent-avatar">AI</span>
              <div><b>LastSeat AI</b><small><i /> Live assistant</small></div>
            </div>
            <div className="agent-head-actions">
              <button type="button" onClick={clearHistory} title="Delete chat history">Clear</button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close AI agent">×</button>
            </div>
          </div>
          <div className="agent-disclaimer">
            Local assistant · no paid API · public-web fetching
          </div>
          <div className="quick-prompts">
            {["Show events", "Open my bookings", "Open seat selection"].map((prompt) => (
              <button key={prompt} onClick={() => send(prompt)} disabled={sending}>{prompt}</button>
            ))}
          </div>
          <div className="chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <article className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>
                <span>{message.role === "assistant" ? "LastSeat AI" : "You"}</span>
                <p>{message.text}</p>
                {message.source && <small>{message.source}</small>}
              </article>
            ))}
            {sending && <article className="chat-message assistant typing"><span>LastSeat AI</span><p>Thinking…</p></article>}
          </div>
          <form
            className="chat-input"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <input
              aria-label="Message the LastSeat agent"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask me anything about LastSeat…"
            />
            <button className="primary" disabled={sending || !input.trim()}>
              {sending ? "…" : "Send"}
            </button>
          </form>
        </section>
      )}
      <button
        className="agent-fab"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close AI agent" : "Open AI agent"}
      >
        <span className="agent-fab-spark">✦</span>
        <span>AI</span>
        <i />
      </button>
    </div>
  );
}

function Simulator({ events }: { events: EventItem[] }) {
  const [eventId, setEventId] = useState("");
  const [mode, setMode] = useState<"safe" | "unsafe">("safe");
  const [concurrency, setConcurrency] = useState(100);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [running, setRunning] = useState(false);
  const run = async () => {
    if (!eventId) return;
    setRunning(true);
    try {
      setResult(await simulatorApi.run({ event_id: eventId, concurrency, mode, replay: true }));
    } finally {
      setRunning(false);
    }
  };
  return (
    <div className="page">
      <section className="panel simulator">
        <div className="panel-head"><div><span>CONCURRENT LOAD LAB</span><h2>Compare unsafe and locking-controlled booking</h2></div></div>
        <div className="controls">
          <label>Event<select value={eventId} onChange={(e) => setEventId(e.target.value)}><option value="">Select event</option>{events.map((e) => <option value={e.id} key={e.id}>{e.title}</option>)}</select></label>
          <label>Mode<select value={mode} onChange={(e) => setMode(e.target.value as "safe" | "unsafe")}><option value="safe">Safe — row lock</option><option value="unsafe">Unsafe — race</option></select></label>
          <label>Concurrent requests<select value={concurrency} onChange={(e) => setConcurrency(Number(e.target.value))}>{[10,50,100,500,1000].map((n) => <option value={n} key={n}>{n}</option>)}</select></label>
          <button className="primary" onClick={run} disabled={running || !eventId}>{running ? "Running…" : "Run simulation"}</button>
        </div>
        {result ? (
          <div>
            <div className="metrics-grid">
              <Metric label="Throughput" value={`${result.throughput_rps} req/s`} hint={`${result.duration_seconds}s duration`} />
              <Metric label="Average latency" value={`${result.average_latency_ms} ms`} hint="Measured request time" />
              <Metric label="P95 latency" value={`${result.p95_latency_ms} ms`} hint="95th percentile" />
              <Metric label="Duplicate bookings" value={String(result.duplicate_bookings)} hint="Successful overbooking" />
            </div>
            <div className="replay">
              <h3>Request replay</h3>
              {result.replay.slice(0, 60).map((item, i) => <span className={item.result} key={i}>{i + 1} · {item.result}</span>)}
            </div>
          </div>
        ) : <div className="empty">Run a simulation against the local PostgreSQL database.</div>}
      </section>
    </div>
  );
}

function Forecast() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { fetch("http://127.0.0.1:8001/api/ml/demand").then((r) => r.json()).then(setData); }, []);
  if (!data) return <div className="empty">Training synthetic model…</div>;
  return (
    <div className="page">
      <section className="panel">
        <div className="panel-head"><div><span>SYNTHETIC DATA · LABELLED</span><h2>Demand forecasting</h2></div><i className="live">ML</i></div>
        <div className="metrics-grid">
          <Metric label="Model MAE" value={String(data.metrics.model_mae)} hint="Lower is better" />
          <Metric label="Baseline MAE" value={String(data.metrics.baseline_mae)} hint="Mean demand baseline" />
          <Metric label="Model R²" value={String(data.metrics.model_r2)} hint="Test split" />
          <Metric label="Synthetic rows" value={String(data.training_rows + data.test_rows)} hint="Generated with seed 42" />
        </div>
        <div className="feature-bars">
          {Object.entries(data.feature_importance).map(([name, value]) => (
            <div key={name}><span>{name}</span><i style={{ width: `${Number(value) * 100}%` }} /><b>{String(value)}</b></div>
          ))}
        </div>
        <div className="limitations"><h3>Model limitations</h3>{data.limitations.map((item: string) => <p key={item}>{item}</p>)}</div>
      </section>
    </div>
  );
}

function Admin({ events, onChanged }: { events: EventItem[]; onChanged: () => void }) {
  const [title, setTitle] = useState("");
  const [seats, setSeats] = useState("100");
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [message, setMessage] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const auth = JSON.parse(localStorage.getItem("lastseat-auth") || "{}") as Auth;
    try {
      const seatCapacity = Number(seats);
      if (!Number.isInteger(seatCapacity) || seatCapacity <= 0) {
        setMessage("Seat capacity must be a positive whole number.");
        return;
      }
      await eventsApi.create({ title, description: "University elective", category: "course", total_seats: seatCapacity, starts_at: null }, auth.access_token);
      setMessage("Event created.");
      setTitle("");
      onChanged();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not create event");
    }
  };
  const removeEvent = async () => {
    if (!deleteTarget) return;
    const auth = JSON.parse(localStorage.getItem("lastseat-auth") || "{}") as Auth;
    try {
      await eventsApi.delete(deleteTarget.id, deletePassword, auth.access_token);
      setMessage("Event deleted.");
      setDeleteTarget(null);
      setDeletePassword("");
      setDeleteError("");
      onChanged();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Could not delete event");
    }
  };
  return (
    <div className="page">
      <section className="panel admin-form">
        <h2>Create course or event</h2>
        <form onSubmit={submit}>
          <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
          <label>
            Seat capacity
            <input
              type="number"
              min="1"
              step="1"
              value={seats}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => {
                const value = event.target.value.replace(/^0+(?=\d)/, "");
                setSeats(value);
              }}
            />
          </label>
          <button className="primary">Create event</button>
        </form>
      </section>
      <section className="panel admin-form delete-panel">
        <h2>Delete event</h2>
        <div className="event-delete-list">
          {events.map((event) => (
            <div key={event.id}>
              <span>{event.title}</span>
              <button
                className="danger"
                onClick={() => {
                  setDeleteTarget(event);
                  setDeletePassword("");
                  setDeleteError("");
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
        {message && <p>{message}</p>}
      </section>
      {deleteTarget && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setDeleteTarget(null)}>
          <section
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <span className="eyebrow">ADMIN CONFIRMATION</span>
            <h2 id="delete-modal-title">Delete "{deleteTarget.title}"?</h2>
            <p>This permanently removes the event and its bookings.</p>
            <label>
              Admin password
              <input
                autoFocus
                type="password"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") removeEvent();
                  if (event.key === "Escape") setDeleteTarget(null);
                }}
              />
            </label>
            {deleteError && <small className="delete-error">{deleteError}</small>}
            <div className="modal-actions">
              <button type="button" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button
                type="button"
                className="danger"
                disabled={!deletePassword}
                onClick={removeEvent}
              >
                Delete event
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
