import { useCallback, useEffect, useState } from "react";
import API from "./services/api";
import {
  ArrowLeft, LayoutDashboard, Film, Building2, CalendarDays,
  Ticket, Plus, Pencil, Trash2, RefreshCw, X, Save
} from "lucide-react";

const emptyForms = {
  movies: { title: "", description: "", genre: "", language: "Hindi", duration: "", releaseDate: "", posterUrl: "" },
  theatres: { name: "", address: "", city: "", state: "", facilities: "", screens: "" },
  shows: { movie: "", theatre: "", screenNumber: "", showDate: "", startTime: "", endTime: "", ticketPrice: "", totalSeats: "" },
};

const getHeaders = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

export default function AdminDashboard({ token, onBack }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForms.movies);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const config = getHeaders(token);
    try {
      const results = await Promise.allSettled([
        API.get("/movies"),
        API.get("/theatres"),
        API.get("/shows"),
        API.get("/bookings/admin/all", config),
      ]);
      const [movieResult, theatreResult, showResult, bookingResult] = results;
      if (movieResult.status === "fulfilled") setMovies(movieResult.value.data.movies || []);
      if (theatreResult.status === "fulfilled") setTheatres(theatreResult.value.data.theatres || []);
      if (showResult.status === "fulfilled") setShows(showResult.value.data.shows || []);
      if (bookingResult.status === "fulfilled") setBookings(bookingResult.value.data.bookings || []);
      const failed = results.find((result) => result.status === "rejected");
      if (failed) setError(failed.reason?.response?.data?.message || "Some dashboard data could not be loaded. Check the API routes and admin access.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadData(); }, [loadData]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForms[activeTab] || {});
    setFormOpen(true);
    setNotice("");
  };

  const openEditForm = (item) => {
    setEditingId(item._id);
    if (activeTab === "movies") {
      setForm({ title: item.title || "", description: item.description || "", genre: Array.isArray(item.genre) ? item.genre.join(", ") : item.genre || "", language: item.language || "", duration: item.duration || "", releaseDate: item.releaseDate ? String(item.releaseDate).slice(0, 10) : "", posterUrl: item.posterUrl || "" });
    } else if (activeTab === "theatres") {
      setForm({ name: item.name || "", address: item.location?.address || "", city: item.location?.city || "", state: item.location?.state || "", facilities: Array.isArray(item.facilities) ? item.facilities.join(", ") : "", screens: item.screens || "" });
    } else if (activeTab === "shows") {
      setForm({ movie: item.movie?._id || item.movie || "", theatre: item.theatre?._id || item.theatre || "", screenNumber: item.screenNumber || "", showDate: item.showDate ? String(item.showDate).slice(0, 10) : "", startTime: item.startTime || "", endTime: item.endTime || "", ticketPrice: item.ticketPrice || "", totalSeats: item.totalSeats || "" });
    }
    setFormOpen(true);
    setNotice("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      let payload = { ...form };
      if (activeTab === "movies") {
        payload = { ...payload, genre: payload.genre.split(",").map((value) => value.trim()).filter(Boolean), duration: Number(payload.duration) };
      } else if (activeTab === "theatres") {
        payload = { name: payload.name, location: { address: payload.address, city: payload.city, state: payload.state }, facilities: payload.facilities.split(",").map((value) => value.trim()).filter(Boolean), screens: Number(payload.screens) };
      } else if (activeTab === "shows") {
        payload = { ...payload, screenNumber: Number(payload.screenNumber), ticketPrice: Number(payload.ticketPrice), totalSeats: Number(payload.totalSeats) };
      }
      const config = getHeaders(token);
      const base = `/${activeTab}`;
      if (editingId) await API.put(`${base}/${editingId}`, payload, config);
      else await API.post(base, payload, config);
      setNotice(`${activeTab.slice(0, -1)} ${editingId ? "updated" : "created"} successfully.`);
      setFormOpen(false);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || `Unable to save ${activeTab.slice(0, -1)}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const label = item.title || item.name || "this record";
    if (!window.confirm(`Are you sure you want to delete ${label}?`)) return;
    try {
      await API.delete(`/${activeTab}/${item._id}`, getHeaders(token));
      setNotice(`${label} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Delete operation failed.");
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "movies", label: "Movies", icon: Film },
    { id: "theatres", label: "Theatres", icon: Building2 },
    { id: "shows", label: "Shows", icon: CalendarDays },
    { id: "bookings", label: "Bookings", icon: Ticket },
  ];

  const renderField = (key, label, type = "text", required = true) => (
    <label className="admin-form-field" key={key}>
      <span>{label}</span>
      {key === "movie" || key === "theatre" ? (
        <select required={required} value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>
          <option value="">Select {label}</option>
          {(key === "movie" ? movies : theatres).map((item) => <option key={item._id} value={item._id}>{item.title || item.name}</option>)}
        </select>
      ) : key === "description" ? (
        <textarea required={required} rows="3" value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      ) : (
        <input required={required} type={type} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      )}
    </label>
  );

  const renderForm = () => {
    if (activeTab === "movies") return <>{renderField("title", "Movie title")}{renderField("description", "Description")}{renderField("genre", "Genres (comma separated)")}{renderField("language", "Language")}{renderField("duration", "Duration (minutes)", "number")}{renderField("releaseDate", "Release date", "date")}{renderField("posterUrl", "Poster URL", "url", false)}</>;
    if (activeTab === "theatres") return <>{renderField("name", "Theatre name")}{renderField("address", "Street address")}{renderField("city", "City")}{renderField("state", "State")}{renderField("facilities", "Facilities (comma separated)", "text", false)}{renderField("screens", "Number of screens", "number")}</>;
    if (activeTab === "shows") return <>{renderField("movie", "Movie")}{renderField("theatre", "Theatre")}{renderField("screenNumber", "Screen number", "number")}{renderField("showDate", "Show date", "date")}{renderField("startTime", "Start time (e.g. 02:00 PM)")}{renderField("endTime", "End time (e.g. 04:30 PM)")}{renderField("ticketPrice", "Ticket price (₹)", "number")}{renderField("totalSeats", "Total seats", "number")}</>;
    return null;
  };

  const rows = activeTab === "movies" ? movies : activeTab === "theatres" ? theatres : shows;

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <div><span className="admin-brand">book<span>my</span>show</span><small>ADMIN CONSOLE</small></div>
        <button className="admin-back-btn" onClick={onBack}><ArrowLeft size={17} /> Back to website</button>
      </header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="admin-sidebar-label">MANAGEMENT</p>
          {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={`admin-nav-item ${activeTab === id ? "active" : ""}`} onClick={() => { setActiveTab(id); setFormOpen(false); setNotice(""); setError(""); }}><Icon size={18} />{label}</button>)}
        </aside>
        <main className="admin-main">
          <div className="admin-heading-row"><div><p className="admin-eyebrow">BOOKMYSHOW / ADMIN</p><h1>{tabs.find((tab) => tab.id === activeTab)?.label}</h1><p>Manage your entertainment platform from one place.</p></div><button className="admin-refresh-btn" onClick={loadData}><RefreshCw size={16} /> Refresh</button></div>
          {error && <div className="admin-alert error">{error}</div>}
          {notice && <div className="admin-alert success">{notice}</div>}
          {loading ? <div className="admin-loading">Loading dashboard data...</div> : <>
            {activeTab === "overview" && <>
              <div className="admin-stat-grid">
                {[{ label: "Total Movies", value: movies.length, icon: Film }, { label: "Theatres", value: theatres.length, icon: Building2 }, { label: "Active Shows", value: shows.length, icon: CalendarDays }, { label: "Bookings", value: bookings.length, icon: Ticket }].map(({ label, value, icon: Icon }) => <div className="admin-stat-card" key={label}><div><span>{label}</span><strong>{value}</strong></div><Icon size={25} /></div>)}
              </div>
              <div className="admin-panel"><h2>Quick actions</h2><div className="admin-quick-actions"><button onClick={() => setActiveTab("movies")}><Film size={18} /> Manage movies</button><button onClick={() => setActiveTab("theatres")}><Building2 size={18} /> Manage theatres</button><button onClick={() => setActiveTab("shows")}><CalendarDays size={18} /> Manage shows</button><button onClick={() => setActiveTab("bookings")}><Ticket size={18} /> View bookings</button></div></div>
            </>}
            {["movies", "theatres", "shows"].includes(activeTab) && <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>{tabs.find((tab) => tab.id === activeTab)?.label} management</h2><p>{rows.length} records found</p></div><button className="admin-primary-btn" onClick={openCreateForm}><Plus size={17} /> Add {activeTab.slice(0, -1)}</button></div>
              {formOpen && <form className="admin-form" onSubmit={handleSave}><div className="admin-form-heading"><h3>{editingId ? "Edit" : "Add"} {activeTab.slice(0, -1)}</h3><button type="button" className="admin-icon-btn" onClick={() => setFormOpen(false)}><X size={18} /></button></div><div className="admin-form-grid">{renderForm()}</div><div className="admin-form-actions"><button type="button" className="admin-secondary-btn" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="admin-primary-btn" disabled={saving}><Save size={16} />{saving ? "Saving..." : "Save record"}</button></div></form>}
              <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name / Title</th><th>Details</th><th>Actions</th></tr></thead><tbody>{rows.map((item) => <tr key={item._id}><td><strong>{item.title || item.name || item.movie?.title || "Show"}</strong><small>{item._id}</small></td><td>{activeTab === "movies" ? `${item.language || ""} ${item.duration ? `• ${item.duration} min` : ""}` : activeTab === "theatres" ? `${item.location?.city || ""}, ${item.location?.state || ""} • ${item.screens || 0} screens` : `${item.theatre?.name || "Theatre"} • ${item.showDate ? new Date(item.showDate).toLocaleDateString() : ""} • ₹${item.ticketPrice ?? ""}`}</td><td><div className="admin-row-actions"><button title="Edit" onClick={() => openEditForm(item)}><Pencil size={16} /></button><button title="Delete" onClick={() => handleDelete(item)}><Trash2 size={16} /></button></div></td></tr>)}{rows.length === 0 && <tr><td colSpan="3" className="admin-empty">No records found.</td></tr>}</tbody></table></div>
            </section>}
            {activeTab === "bookings" && <section className="admin-panel"><div className="admin-panel-heading"><div><h2>All customer bookings</h2><p>{bookings.length} bookings found</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer</th><th>Movie / Theatre</th><th>Seats</th><th>Amount</th><th>Status</th></tr></thead><tbody>{bookings.map((booking) => <tr key={booking._id}><td><strong>{booking.user?.name || "Customer"}</strong><small>{booking.user?.email || ""}</small></td><td>{booking.show?.movie?.title || "Movie unavailable"}<small>{booking.show?.theatre?.name || "Theatre unavailable"}</small></td><td>{booking.seats?.join(", ") || booking.numberOfTickets}</td><td>₹{booking.totalAmount}</td><td><span className={`admin-status ${booking.bookingStatus || "pending"}`}>{booking.bookingStatus || "unknown"}</span></td></tr>)}{bookings.length === 0 && <tr><td colSpan="5" className="admin-empty">No bookings found. If the API reports an error, verify the admin bookings route.</td></tr>}</tbody></table></div></section>}
          </>}
        </main>
      </div>
    </div>
  );
}
