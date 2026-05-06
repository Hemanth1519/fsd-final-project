import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AlertMessage from "../components/AlertMessage";
import Loader from "../components/Loader";
import { eventService } from "../services/eventService";

function getMonthKey(dateValue) {
  return new Date(dateValue).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadEvents() {
      try {
        setLoading(true);
        setError("");
        const response = await eventService.getEvents({ page: 1, limit: 50, sortBy: "date", order: "asc" });
        setEvents(response.data);
      } catch (apiError) {
        setError(apiError.response?.data?.message || "Failed to load calendar");
      } finally {
        setLoading(false);
      }
    }

    loadEvents();
  }, []);

  const groupedEvents = useMemo(() => {
    return events.reduce((groups, event) => {
      const monthKey = getMonthKey(event.date);
      return {
        ...groups,
        [monthKey]: [...(groups[monthKey] || []), event]
      };
    }, {});
  }, [events]);

  if (loading) return <Loader message="Loading calendar..." />;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Event Calendar</h1>
        <Link className="btn btn-outline-secondary" to="/">
          Back to Events
        </Link>
      </div>
      <AlertMessage message={error} />
      {!events.length ? (
        <div className="alert alert-info">No events scheduled yet.</div>
      ) : (
        <div className="calendar-board">
          {Object.entries(groupedEvents).map(([month, monthEvents]) => (
            <section key={month} className="calendar-month">
              <h2>{month}</h2>
              <div className="calendar-list">
                {monthEvents.map((event) => (
                  <Link key={event.id} className="calendar-event" to={`/events/${event.id}`}>
                    <span className="calendar-date">
                      {new Date(event.date).toLocaleDateString(undefined, { day: "2-digit" })}
                    </span>
                    <span>
                      <strong>{event.title}</strong>
                      <small>
                        {event.category || "Event"} · {event.venue}
                      </small>
                    </span>
                    <span className="badge rounded-pill text-bg-success">{event.seats} seats</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default CalendarPage;
