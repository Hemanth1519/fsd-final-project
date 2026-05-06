const transporter = require("../config/email");

async function sendBookingConfirmation(user, event, ticketsCount) {
  if (!transporter || !user?.email) {
    return { sent: false, reason: "Email transport not configured" };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@department-events.local",
    to: user.email,
    subject: `Booking Confirmed: ${event.title}`,
    html: `
      <h2>Booking Confirmed</h2>
      <p>Hello ${user.name},</p>
      <p>Your booking for <strong>${event.title}</strong> is confirmed.</p>
      <ul>
        <li>Date: ${new Date(event.date).toLocaleString()}</li>
        <li>Venue: ${event.venue}</li>
        <li>Tickets: ${ticketsCount}</li>
      </ul>
      <p>See you at the event.</p>
    `
  });

  return { sent: true };
}

async function sendOTP(email, otpCode, purpose = 'login') {
  if (!transporter || !email) {
    return { sent: false, reason: "Email transport not configured" };
  }

  const purposeText = {
    'login': 'login verification',
    'booking': 'booking confirmation',
    'payment': 'payment verification'
  };

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@department-events.local",
    to: email,
    subject: `OTP for ${purposeText[purpose] || purpose}`,
    html: `
      <h2>One-Time Password</h2>
      <p>Your OTP for ${purposeText[purpose] || purpose} is:</p>
      <h1 style="font-size: 32px; font-weight: bold; color: #007bff;">${otpCode}</h1>
      <p>This OTP will expire in 5 minutes.</p>
      <p>If you didn't request this OTP, please ignore this email.</p>
    `
  });

  return { sent: true };
}

async function sendEventReminder(user, event, hoursUntilEvent) {
  if (!transporter || !user?.email) {
    return { sent: false, reason: "Email transport not configured" };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@department-events.local",
    to: user.email,
    subject: `Reminder: ${event.title} starts soon`,
    html: `
      <h2>Event Reminder</h2>
      <p>Hello ${user.name},</p>
      <p>This is a reminder that <strong>${event.title}</strong> is starting in ${hoursUntilEvent} hour(s).</p>
      <ul>
        <li>Date: ${new Date(event.date).toLocaleString()}</li>
        <li>Venue: ${event.venue}</li>
      </ul>
      <p>We look forward to seeing you there!</p>
    `
  });

  return { sent: true };
}

async function sendReceipt(user, booking, event, qrCodeUrl = null) {
  if (!transporter || !user?.email) {
    return { sent: false, reason: "Email transport not configured" };
  }

  let qrCodeHtml = '';
  if (qrCodeUrl) {
    qrCodeHtml = `
      <h3>QR Code for Check-in</h3>
      <img src="${qrCodeUrl}" alt="QR Code" style="max-width: 200px;" />
    `;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@department-events.local",
    to: user.email,
    subject: `Receipt for ${event.title}`,
    html: `
      <h2>Transaction Receipt</h2>
      <p>Hello ${user.name},</p>
      <p>Thank you for your booking. Here are your transaction details:</p>

      <h3>Event Details</h3>
      <ul>
        <li><strong>Event:</strong> ${event.title}</li>
        <li><strong>Date:</strong> ${new Date(event.date).toLocaleString()}</li>
        <li><strong>Venue:</strong> ${event.venue}</li>
        <li><strong>Tickets:</strong> ${booking.tickets_count}</li>
      </ul>

      <h3>Payment Details</h3>
      <ul>
        <li><strong>Payment Method:</strong> ${booking.payment_method}</li>
        <li><strong>Status:</strong> ${booking.payment_status}</li>
        <li><strong>Booking ID:</strong> ${booking.id}</li>
        <li><strong>Booking Date:</strong> ${new Date(booking.created_at).toLocaleString()}</li>
      </ul>

      ${qrCodeHtml}

      <p>Please keep this receipt for your records.</p>
    `
  });

  return { sent: true };
}

module.exports = {
  sendBookingConfirmation,
  sendOTP,
  sendEventReminder,
  sendReceipt
};
