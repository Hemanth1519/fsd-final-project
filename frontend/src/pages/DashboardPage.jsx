import { useEffect, useState } from "react";
import AlertMessage from "../components/AlertMessage";
import Loader from "../components/Loader";
import { bookingService } from "../services/bookingService";
import { receiptService } from "../services/receiptService";
import { useToast } from "../contexts/ToastContext";

function formatPaymentDetails(booking) {
  if (booking.payment_method === "upi") {
    return `UPI via ${booking.upi_id || "saved UPI"}`;
  }
  return `${booking.card_brand} ending in ${booking.card_last4}`;
}

function DashboardPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);
  const [receiptLoadingId, setReceiptLoadingId] = useState(null);
  const [receiptByBookingId, setReceiptByBookingId] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await bookingService.myBookings();
      setBookings(response.data);
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Could not load your bookings");
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (bookingId) => {
    const confirmed = window.confirm("Cancel this booking and restore the seats?");
    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      setError("");
      await bookingService.cancelBooking(bookingId);
      showToast("Booking cancelled");
      await fetchBookings();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Could not cancel booking");
    } finally {
      setCancellingId(null);
    }
  };

  const toggleReceipt = async (bookingId) => {
    if (receiptByBookingId[bookingId]) {
      setReceiptByBookingId((current) => {
        const next = { ...current };
        delete next[bookingId];
        return next;
      });
      return;
    }

    try {
      setReceiptLoadingId(bookingId);
      setError("");
      const receipt = await receiptService.getReceiptData(bookingId);
      setReceiptByBookingId((current) => ({ ...current, [bookingId]: receipt }));
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Could not load receipt");
    } finally {
      setReceiptLoadingId(null);
    }
  };

  const downloadReceipt = async (bookingId) => {
    try {
      setError("");
      const blob = await receiptService.downloadReceipt(bookingId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt-${bookingId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Could not download receipt");
    }
  };

  const emailReceipt = async (bookingId) => {
    try {
      setError("");
      await receiptService.emailReceipt(bookingId);
      showToast("Receipt emailed");
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Could not email receipt");
    }
  };

  if (loading) return <Loader message="Loading dashboard..." />;

  return (
    <div>
      <h1 className="h3 mb-3">My Bookings</h1>
      <AlertMessage message={error} />

      {!bookings.length ? (
        <div className="alert alert-info">You have not booked any events yet.</div>
      ) : (
        <div className="row g-3">
          {bookings.map((booking) => (
            <div key={booking.id} className="col-md-6 col-lg-4">
              <div className="card border-0 shadow-sm h-100">
                <img
                  src={
                    booking.event_image_url ||
                    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80"
                  }
                  alt={booking.event_title}
                  className="card-img-top"
                  style={{ height: 180, objectFit: "cover" }}
                />
                <div className="card-body">
                  <h2 className="h6">{booking.event_title}</h2>
                  <p className="mb-1 small text-muted">
                    <strong>Date:</strong> {new Date(booking.event_date).toLocaleString()}
                  </p>
                  <p className="mb-1 small text-muted">
                    <strong>Venue:</strong> {booking.event_venue}
                  </p>
                  <p className="mb-0">
                    <strong>Tickets:</strong> {booking.tickets_count}
                  </p>
                  <p className="mb-1 mt-2 small text-muted">
                    <strong>Payment:</strong> {formatPaymentDetails(booking)}
                  </p>
                  <p className="mb-0 small text-muted text-capitalize">
                    <strong>Status:</strong> {booking.status || booking.payment_status}
                  </p>
                  {booking.status !== "cancelled" && (
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        type="button"
                        disabled={receiptLoadingId === booking.id}
                        onClick={() => toggleReceipt(booking.id)}
                      >
                        {receiptByBookingId[booking.id]
                          ? "Hide Receipt"
                          : receiptLoadingId === booking.id
                            ? "Loading..."
                            : "Receipt"}
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        type="button"
                        onClick={() => downloadReceipt(booking.id)}
                      >
                        Download PDF
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        type="button"
                        onClick={() => emailReceipt(booking.id)}
                      >
                        Email
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => cancelBooking(booking.id)}
                      >
                        {cancellingId === booking.id ? "Cancelling..." : "Cancel Booking"}
                      </button>
                    </div>
                  )}
                  {receiptByBookingId[booking.id] && (
                    <div className="receipt-preview mt-3">
                      <div>
                        <span>Transaction</span>
                        <strong>{receiptByBookingId[booking.id].payment.transactionId}</strong>
                      </div>
                      <div>
                        <span>Paid</span>
                        <strong className="text-capitalize">{receiptByBookingId[booking.id].payment.status}</strong>
                      </div>
                      {receiptByBookingId[booking.id].qrCode && (
                        <img
                          src={receiptByBookingId[booking.id].qrCode}
                          alt={`QR code for booking ${booking.id}`}
                          className="receipt-qr"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
