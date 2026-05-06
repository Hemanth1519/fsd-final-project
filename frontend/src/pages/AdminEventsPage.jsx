import { useEffect, useState } from "react";
import AlertMessage from "../components/AlertMessage";
import Loader from "../components/Loader";
import { bookingService } from "../services/bookingService";
import { eventService } from "../services/eventService";
import { useToast } from "../contexts/ToastContext";

const initialFormState = {
  title: "",
  description: "",
  category: "Seminar",
  date: "",
  venue: "",
  seats: 0,
  imageUrl: ""
};

function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [form, setForm] = useState(initialFormState);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const response = await eventService.getEvents({ page: 1, limit: 100, sortBy: "date", order: "asc" });
      setEvents(response.data);
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to load admin events");
    } finally {
      setLoading(false);
    }
  };

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const startEdit = (event) => {
    clearMessages();
    setSelectedEventId(event.id);
    setForm({
      title: event.title,
      description: event.description,
      category: event.category || "Seminar",
      date: event.date ? new Date(event.date).toISOString().slice(0, 16) : "",
      venue: event.venue,
      seats: event.seats,
      imageUrl: event.image_url || ""
    });
  };

  const resetForm = () => {
    setSelectedEventId(null);
    setForm(initialFormState);
  };

  const validateForm = () => {
    if (!form.title || !form.description || !form.date || !form.venue) {
      setError("All event fields except image URL are required");
      return false;
    }

    if (Number(form.seats) < 0) {
      setError("Seats cannot be negative");
      return false;
    }

    return true;
  };

  const onSubmit = async (eventArg) => {
    eventArg.preventDefault();
    clearMessages();

    if (!validateForm()) return;

    const payload = {
      title: form.title,
      description: form.description,
      category: form.category,
      date: form.date,
      venue: form.venue,
      seats: Number(form.seats),
      imageUrl: form.imageUrl
    };

    try {
      setSaving(true);
      if (selectedEventId) {
        await eventService.updateEvent(selectedEventId, payload);
        setSuccess("Event updated successfully");
        showToast("Event updated");
      } else {
        await eventService.createEvent(payload);
        setSuccess("Event created successfully");
        showToast("Event created");
      }
      await loadEvents();
      resetForm();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to save event");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (eventId) => {
    clearMessages();
    const confirmed = window.confirm("Delete this event?");
    if (!confirmed) return;

    try {
      await eventService.deleteEvent(eventId);
      setSuccess("Event deleted successfully");
      showToast("Event deleted");
      await loadEvents();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to delete event");
    }
  };

  const onExportBookings = async () => {
    clearMessages();
    try {
      const csvBlob = await bookingService.exportCsv();
      const url = URL.createObjectURL(csvBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "event-bookings.csv";
      link.click();
      URL.revokeObjectURL(url);
      showToast("Bookings CSV exported");
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to export bookings");
    }
  };

  if (loading) return <Loader message="Loading admin panel..." />;

  return (
    <div className="row g-4">
      <div className="col-lg-5">
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <h1 className="h4">{selectedEventId ? "Update Event" : "Create Event"}</h1>
            <AlertMessage type="success" message={success} />
            <AlertMessage message={error} />
            <form onSubmit={onSubmit} className="d-grid gap-3">
              <input
                className="form-control"
                name="title"
                value={form.title}
                onChange={onChange}
                placeholder="Title"
                required
              />
              <textarea
                className="form-control"
                name="description"
                value={form.description}
                onChange={onChange}
                rows={4}
                placeholder="Description"
                required
              />
              <select className="form-select" name="category" value={form.category} onChange={onChange} required>
                <option value="Technical Fest">Technical Fest</option>
                <option value="Workshop">Workshop</option>
                <option value="Seminar">Seminar</option>
                <option value="Colloquium">Colloquium</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Demo Day">Demo Day</option>
                <option value="Talk">Talk</option>
                <option value="Expo">Expo</option>
              </select>
              <input
                className="form-control"
                type="datetime-local"
                name="date"
                value={form.date}
                onChange={onChange}
                required
              />
              <input
                className="form-control"
                name="venue"
                value={form.venue}
                onChange={onChange}
                placeholder="Venue"
                required
              />
              <input
                className="form-control"
                type="number"
                min={0}
                name="seats"
                value={form.seats}
                onChange={onChange}
                placeholder="Available Seats"
                required
              />
              <input
                className="form-control"
                name="imageUrl"
                value={form.imageUrl}
                onChange={onChange}
                placeholder="Image URL (optional)"
              />
              <div className="d-flex gap-2">
                <button className="btn btn-primary flex-grow-1" type="submit" disabled={saving}>
                  {saving ? "Saving..." : selectedEventId ? "Update Event" : "Create Event"}
                </button>
                {selectedEventId && (
                  <button className="btn btn-outline-secondary" type="button" onClick={resetForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="col-lg-7">
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 mb-0">All Events</h2>
              <button className="btn btn-sm btn-outline-primary" type="button" onClick={onExportBookings}>
                Export Bookings CSV
              </button>
            </div>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Venue</th>
                    <th>Seats</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!events.length ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted">
                        No events yet.
                      </td>
                    </tr>
                  ) : (
                    events.map((event) => (
                      <tr key={event.id}>
                        <td>{event.title}</td>
                        <td>{event.category || "Event"}</td>
                        <td>{new Date(event.date).toLocaleString()}</td>
                        <td>{event.venue}</td>
                        <td>{event.seats}</td>
                        <td className="d-flex gap-2">
                          <button className="btn btn-sm btn-outline-primary" onClick={() => startEdit(event)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(event.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminEventsPage;
