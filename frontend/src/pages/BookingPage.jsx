import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AlertMessage from "../components/AlertMessage";
import Loader from "../components/Loader";
import { bookingService } from "../services/bookingService";
import { eventService } from "../services/eventService";
import { otpService } from "../services/otpService";
import { receiptService } from "../services/receiptService";
import { useToast } from "../contexts/ToastContext";

function getApiErrorMessage(apiError, fallbackMessage) {
  const responseData = apiError.response?.data;
  if (Array.isArray(responseData?.errors) && responseData.errors.length > 0) {
    return responseData.errors[0].msg;
  }

  return responseData?.message || fallbackMessage;
}

function BookingPage() {
  const { showToast } = useToast();
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [ticketsCount, setTicketsCount] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [cardHolderName, setCardHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");
  const [cvv, setCvv] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [otpId, setOtpId] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpDelivery, setOtpDelivery] = useState(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadEvent();
  }, [id]);

  const loadEvent = async () => {
    try {
      setLoading(true);
      const response = await eventService.getEvent(id);
      setEvent(response.data);
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, "Unable to load event"));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (eventArg) => {
    eventArg.preventDefault();
    setError("");
    setBookingSuccess(null);
    setReceipt(null);

    if (!ticketsCount || ticketsCount < 1 || ticketsCount > 10) {
      setError("Please select between 1 and 10 tickets");
      return;
    }

    if (ticketsCount > event.seats) {
      setError(`Only ${event.seats} seats are available`);
      return;
    }

    if (!cardHolderName.trim()) {
      setError(paymentMethod === "upi" ? "Enter the payer name" : "Enter the name shown on the card");
      return;
    }

    if (paymentMethod === "card") {
      if (cardNumber.replace(/\s+/g, "").length < 13) {
        setError("Enter a valid card number");
        return;
      }

      if (!expiryMonth || !expiryYear) {
        setError("Enter the card expiry month and year");
        return;
      }

      if (!/^\d{3,4}$/.test(cvv)) {
        setError("Enter a valid CVV");
        return;
      }
    }

    if (paymentMethod === "upi" && !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
      setError("Enter a valid UPI ID");
      return;
    }

    if (!otpVerified || !otpId) {
      setError("Please verify the payment OTP before confirming the booking");
      return;
    }

    try {
      setSubmitting(true);
      const response = await bookingService.createBooking({
        eventId: Number(id),
        ticketsCount: Number(ticketsCount),
        paymentMethod,
        cardHolderName: cardHolderName.trim(),
        cardNumber: paymentMethod === "card" ? cardNumber.replace(/\s+/g, "") : "",
        expiryMonth: paymentMethod === "card" ? Number(expiryMonth) : "",
        expiryYear: paymentMethod === "card" ? Number(expiryYear) : "",
        cvv: paymentMethod === "card" ? cvv : "",
        upiId: paymentMethod === "upi" ? upiId.trim().toLowerCase() : "",
        otpId: Number(otpId)
      });

      setBookingSuccess(response.data);
      const receiptResponse = await receiptService.getReceiptData(response.data.bookingId);
      setReceipt(receiptResponse);
      showToast("Booking confirmed");
      setCardNumber("");
      setCvv("");
      setUpiId("");
      setOtpCode("");
      setOtpId("");
      setOtpVerified(false);
      setOtpDelivery(null);
      await loadEvent();
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, "Booking failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const sendPaymentOtp = async () => {
    try {
      setOtpSending(true);
      setError("");
      const response = await otpService.generate("payment");
      setOtpId(response.otpId);
      setOtpVerified(false);
      setOtpDelivery(response);
      showToast(response.emailSent ? `OTP sent to ${response.email}` : "OTP generated for testing");
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, "Could not send OTP"));
    } finally {
      setOtpSending(false);
    }
  };

  const verifyPaymentOtp = async () => {
    if (!otpCode.trim()) {
      setError("Enter the OTP sent to your email");
      return;
    }

    try {
      setOtpVerifying(true);
      setError("");
      await otpService.verify({ otpCode: otpCode.trim(), purpose: "payment" });
      setOtpVerified(true);
      showToast("OTP verified");
    } catch (apiError) {
      setOtpVerified(false);
      setError(getApiErrorMessage(apiError, "Invalid or expired OTP"));
    } finally {
      setOtpVerifying(false);
    }
  };

  if (loading) return <Loader message="Preparing booking..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <h2 className="h4 mb-3">Book Tickets</h2>
            <p className="mb-1">
              <strong>Event:</strong> {event?.title}
            </p>
            <p className="mb-1">
              <strong>Date:</strong> {event?.date ? new Date(event.date).toLocaleString() : "-"}
            </p>
            <p className="mb-3">
              <strong>Seats Available:</strong> {event?.seats ?? 0}
            </p>

            <AlertMessage message={error} />

            {bookingSuccess && (
              <div className="alert alert-success">
                <h3 className="h6">Booking Confirmed</h3>
                <p className="mb-1">Booking ID: {bookingSuccess.bookingId}</p>
                {bookingSuccess.paymentMethod === "upi" ? (
                  <p className="mb-1">Payment: UPI via {bookingSuccess.upiId}</p>
                ) : (
                  <p className="mb-1">
                    Payment: {bookingSuccess.cardBrand} ending in {bookingSuccess.cardLast4}
                  </p>
                )}
                <p className="mb-0">Remaining Seats: {bookingSuccess.remainingSeats}</p>
                {receipt && (
                  <div className="receipt-preview mt-3">
                    <div>
                      <span>Transaction</span>
                      <strong>{receipt.payment.transactionId}</strong>
                    </div>
                    <div>
                      <span>Receipt for</span>
                      <strong>{receipt.user.email}</strong>
                    </div>
                    {receipt.qrCode && (
                      <img src={receipt.qrCode} alt="Booking QR code" className="receipt-qr" />
                    )}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={onSubmit} className="d-grid gap-3">
              <div className="checkout-summary">
                <div>
                  <span>Tickets</span>
                  <strong>{ticketsCount || 0}</strong>
                </div>
                <div>
                  <span>Method</span>
                  <strong>{paymentMethod.toUpperCase()}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>Demo checkout</strong>
                </div>
              </div>
              <div>
                <label className="form-label">Number of Tickets</label>
                <input
                  type="number"
                  className="form-control"
                  min={1}
                  max={10}
                  value={ticketsCount}
                  onChange={(e) => setTicketsCount(Number(e.target.value))}
                  required
                />
              </div>
              <div>
                <label className="form-label">Payment Method</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  required
                >
                  <option value="card">Credit or Debit Card</option>
                  <option value="upi">UPI</option>
                </select>
              </div>
              <div>
                <label className="form-label">{paymentMethod === "upi" ? "Payer Name" : "Name on Card"}</label>
                <input
                  type="text"
                  className="form-control"
                  value={cardHolderName}
                  onChange={(e) => setCardHolderName(e.target.value)}
                  placeholder={paymentMethod === "upi" ? "Aditi Sharma" : "Aditi Sharma"}
                  required
                />
              </div>
              {paymentMethod === "card" ? (
                <>
                  <div>
                    <label className="form-label">Card Number</label>
                    <input
                      type="text"
                      className="form-control"
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      required
                    />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label">Expiry Month</label>
                      <input
                        type="number"
                        className="form-control"
                        min={1}
                        max={12}
                        value={expiryMonth}
                        onChange={(e) => setExpiryMonth(e.target.value)}
                        placeholder="12"
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Expiry Year</label>
                      <input
                        type="number"
                        className="form-control"
                        min={new Date().getFullYear()}
                        max={new Date().getFullYear() + 20}
                        value={expiryYear}
                        onChange={(e) => setExpiryYear(e.target.value)}
                        placeholder="2028"
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">CVV</label>
                      <input
                        type="password"
                        className="form-control"
                        inputMode="numeric"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        placeholder="123"
                        required
                      />
                    </div>
                  </div>
                  <div className="small text-muted">
                    Demo flow: the app validates the card form and stores only the brand plus last 4 digits.
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="form-label">UPI ID</label>
                    <input
                      type="text"
                      className="form-control"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="aditi@oksbi"
                      required
                    />
                  </div>
                  <div className="small text-muted">
                    Demo flow: the app stores a masked UPI ID for display after payment.
                  </div>
                </>
              )}
              <div className="otp-panel">
                <div>
                  <label className="form-label">Email OTP Verification</label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      inputMode="numeric"
                      maxLength={10}
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value);
                        setOtpVerified(false);
                      }}
                      placeholder="Enter OTP"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={sendPaymentOtp}
                      disabled={otpSending}
                    >
                      {otpSending ? "Sending..." : otpId ? "Resend" : "Send OTP"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={verifyPaymentOtp}
                      disabled={otpVerifying || !otpId}
                    >
                      {otpVerifying ? "Checking..." : "Verify"}
                    </button>
                  </div>
                  <div className={`small mt-1 ${otpVerified ? "text-success" : "text-muted"}`}>
                    {otpVerified
                      ? "OTP verified. You can confirm the booking."
                      : otpDelivery?.emailSent
                        ? `OTP sent to ${otpDelivery.email}.`
                        : otpDelivery?.devOtp
                          ? `SMTP is not configured. Test OTP: ${otpDelivery.devOtp}`
                          : "A 6-digit OTP is required before payment is accepted."}
                  </div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={submitting || !event?.seats}>
                {submitting ? "Booking..." : "Confirm Booking"}
              </button>
              <Link to={`/events/${id}`} className="btn btn-outline-secondary">
                Back to Event
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingPage;
