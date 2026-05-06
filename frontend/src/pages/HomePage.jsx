import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";
import TagFilter from "../components/TagFilter";
import Loader from "../components/Loader";
import AlertMessage from "../components/AlertMessage";
import { eventService } from "../services/eventService";
import { notificationService } from "../services/notificationService";
import { useAuth } from "../contexts/AuthContext";

const initialFilters = {
  search: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  sortBy: "date",
  order: "asc"
};

function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [selectedTags, setSelectedTags] = useState([]);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Initialize WebSocket for logged-in users
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      notificationService.initializeSocket(user.id);
    }

    return () => {
      // Cleanup on unmount
      // Keep connection alive for notification updates
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    fetchEvents();
  }, [page, filters, selectedTags]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await eventService.getEvents({
        ...filters,
        page,
        limit: 6
      });

      setEvents(response.data);
      setPagination(response.pagination);
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  const onFilterChange = (event) => {
    const { name, value } = event.target;
    setPage(1);
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleTagsChange = (tags) => {
    setPage(1);
    setSelectedTags(tags);
  };

  const resetFilters = () => {
    setPage(1);
    setFilters(initialFilters);
    setSelectedTags([]);
  };

  const upcomingEvents = events.slice(0, 3);
  const totalVisibleSeats = events.reduce((sum, event) => sum + Number(event.seats || 0), 0);

  return (
    <div>
      <section className="hero-card mb-4">
        <h1 className="display-6 fw-bold mb-2">Tech Event Ticket Booking</h1>
        <p className="mb-0 text-secondary">
          Browse technical fests, seminars, and workshops. Reserve your seat before events are sold out.
        </p>
        <div className="hero-stats mt-4">
          <div>
            <strong>{pagination.total || events.length}</strong>
            <span>Events</span>
          </div>
          <div>
            <strong>{totalVisibleSeats}</strong>
            <span>Visible seats</span>
          </div>
          <div>
            <strong>{upcomingEvents[0]?.category || "Upcoming"}</strong>
            <span>Next highlight</span>
          </div>
        </div>
      </section>

      {!!upcomingEvents.length && (
        <section className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h2 className="h5 mb-0">Upcoming Highlights</h2>
            <Link className="btn btn-sm btn-outline-primary" to="/calendar">
              Calendar View
            </Link>
          </div>
          <div className="highlight-strip">
            {upcomingEvents.map((event) => (
              <div key={event.id} className="highlight-item">
                <span className="badge text-bg-info">{event.category || "Event"}</span>
                <strong>{event.title}</strong>
                <small>{new Date(event.date).toLocaleDateString()}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <EventFilters filters={filters} onChange={onFilterChange} onReset={resetFilters} />
      <TagFilter onTagsChange={handleTagsChange} selectedTags={selectedTags} />
      <AlertMessage message={error} />

      {loading ? (
        <Loader message="Loading events..." />
      ) : (
        <>
          {!events.length ? (
            <div className="alert alert-warning">No events found for selected filters.</div>
          ) : (
            <div className="row g-4">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}

          <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
            <button
              className="btn btn-outline-primary"
              disabled={pagination.page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
              type="button"
            >
              Previous
            </button>
            <span className="fw-semibold">
              Page {pagination.page} of {pagination.totalPages || 1}
            </span>
            <button
              className="btn btn-outline-primary"
              disabled={pagination.page >= (pagination.totalPages || 1)}
              onClick={() => setPage((prev) => prev + 1)}
              type="button"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default HomePage;
