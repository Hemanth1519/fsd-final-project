import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Loader from "../components/Loader";
import AlertMessage from "../components/AlertMessage";
import { eventService } from "../services/eventService";

function EventDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadEventDetails();
  }, [id]);

  const loadEventDetails = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await eventService.getEvent(id);
      setEvent(response.data);
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Failed to load event details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader message="Loading event details..." />;
  if (error) return <AlertMessage message={error} />;
  if (!event) return <AlertMessage message="Event not found" />;

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <img
          src={
            event.image_url ||
            "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80"
          }
          alt={event.title}
          className="img-fluid rounded shadow-sm w-100"
          style={{ maxHeight: 400, objectFit: "cover" }}
        />
      </div>
      <div className="col-lg-5">
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <h2 className="h3 fw-bold">{event.title}</h2>
            <span className="badge rounded-pill text-bg-info mb-3">{event.category || "Event"}</span>
            <p className="text-muted">{event.description}</p>
            <div className="mb-3">
              <p className="mb-1">
                <strong>Date:</strong> {new Date(event.date).toLocaleString()}
              </p>
              <p className="mb-1">
                <strong>Venue:</strong> {event.venue}
              </p>
              <p className="mb-0">
                <strong>Seats Available:</strong> {event.seats}
              </p>
            </div>
            <div className="d-grid gap-2">
              <Link className={`btn btn-primary ${event.seats <= 0 ? "disabled" : ""}`} to={`/events/${event.id}/book`}>
                {event.seats <= 0 ? "Sold Out" : "Book Tickets"}
              </Link>
              <Link className="btn btn-outline-secondary" to="/">
                Back to Events
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EventDetailsPage;
