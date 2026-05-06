const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Booking = require('../models/bookingModel');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');

// Generate QR code data URL
async function generateQRCode(bookingId) {
  try {
    const qrData = JSON.stringify({
      bookingId,
      type: 'event_ticket',
      issuedAt: new Date().toISOString()
    });
    return await QRCode.toDataURL(qrData);
  } catch (error) {
    console.error('Error generating QR code:', error);
    return null;
  }
}

// Generate PDF receipt
async function generatePDFReceipt(booking, event, user) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 48 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      doc.fontSize(20).text('Event Booking Receipt', { align: 'center' });
      doc.moveDown();

      doc.fontSize(14).text(`Booking ID: ${booking.id}`);
      doc.text(`Date: ${new Date(booking.created_at).toLocaleDateString()}`);
      doc.moveDown();

      doc.fontSize(12).text('Customer Details:');
      doc.text(`Name: ${user.name}`);
      doc.text(`Email: ${user.email}`);
      doc.moveDown();

      doc.text('Event Details:');
      doc.text(`Event: ${event.title}`);
      doc.text(`Date: ${new Date(event.date).toLocaleString()}`);
      doc.text(`Venue: ${event.venue}`);
      doc.text(`Tickets: ${booking.tickets_count}`);
      doc.moveDown();

      doc.text('Payment Details:');
      doc.text(`Payment Method: ${booking.payment_method}`);
      doc.text(`Status: ${booking.payment_status}`);
      doc.text(`Transaction ID: TXN-${String(booking.id).padStart(6, '0')}`);
      if (booking.card_last4) {
        doc.text(`${booking.card_brand || 'Card'}: **** **** **** ${booking.card_last4}`);
      }
      if (booking.upi_id) {
        doc.text(`UPI ID: ${booking.upi_id}`);
      }
      doc.moveDown();

      if (booking.qrCodeUrl) {
        const qrBuffer = Buffer.from(booking.qrCodeUrl.split(',')[1], 'base64');
        doc.text('Check-in QR Code:');
        doc.image(qrBuffer, { width: 120 });
        doc.moveDown();
      }

      doc.fontSize(10).text('Thank you for your booking!', { align: 'center' });
      doc.text('Please keep this receipt for your records.', { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// Generate receipt for a booking
exports.generateReceipt = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { bookingId } = req.params;
    const userId = req.user?.id; // From auth middleware

    // Get booking with related data
    const booking = await Booking.findByIdWithDetails(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user owns this booking or is admin
    if (booking.user_id !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const event = mapEventFromBooking(booking);
    const user = mapUserFromBooking(booking);
    const qrCodeUrl = await generateQRCode(booking.id);
    await generatePDFReceipt({ ...booking, qrCodeUrl }, event, user);

    // Send receipt via email
    try {
      await emailService.sendReceipt(user, booking, event, qrCodeUrl);
    } catch (emailError) {
      console.error('Failed to send receipt email:', emailError);
    }

    // Return receipt data
    res.status(200).json({
      message: 'Receipt generated successfully',
      receipt: {
        bookingId: booking.id,
        event: {
          title: event.title,
          date: event.date,
          venue: event.venue
        },
        user: {
          name: user.name,
          email: user.email
        },
        payment: {
          method: booking.payment_method,
          status: booking.payment_status,
          tickets: booking.tickets_count,
          transactionId: getTransactionId(booking.id),
          cardLast4: booking.card_last4,
          cardBrand: booking.card_brand,
          upiId: booking.upi_id
        },
        qrCode: qrCodeUrl,
        pdfGenerated: true
      }
    });
  } catch (error) {
    console.error('Error generating receipt:', error);
    res.status(500).json({ message: 'Failed to generate receipt' });
  }
};

// Download PDF receipt
exports.downloadReceipt = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    const booking = await Booking.findByIdWithDetails(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user_id !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const event = mapEventFromBooking(booking);
    const user = mapUserFromBooking(booking);
    const qrCodeUrl = await generateQRCode(booking.id);
    const pdfBuffer = await generatePDFReceipt({ ...booking, qrCodeUrl }, event, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${booking.id}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error downloading receipt:', error);
    res.status(500).json({ message: 'Failed to download receipt' });
  }
};

// Get receipt data (without PDF generation)
exports.getReceiptData = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user?.id;

    const booking = await Booking.findByIdWithDetails(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user_id !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const event = mapEventFromBooking(booking);
    const user = mapUserFromBooking(booking);
    const qrCodeUrl = await generateQRCode(booking.id);

    res.status(200).json({
      bookingId: booking.id,
      event: {
        title: event.title,
        date: event.date,
        venue: event.venue,
        category: event.category
      },
      user: {
        name: user.name,
        email: user.email
      },
      payment: {
        method: booking.payment_method,
        status: booking.payment_status,
        tickets: booking.tickets_count,
        cardLast4: booking.card_last4,
        cardBrand: booking.card_brand,
        upiId: booking.upi_id,
        transactionId: getTransactionId(booking.id)
      },
      qrCode: qrCodeUrl,
      bookingDate: booking.created_at
    });
  } catch (error) {
    console.error('Error getting receipt data:', error);
    res.status(500).json({ message: 'Failed to get receipt data' });
  }
};

function getTransactionId(bookingId) {
  return `TXN-${String(bookingId).padStart(6, '0')}`;
}

function mapEventFromBooking(booking) {
  return {
    title: booking.event_title,
    date: booking.event_date,
    venue: booking.event_venue,
    category: booking.event_category
  };
}

function mapUserFromBooking(booking) {
  return {
    name: booking.user_name,
    email: booking.user_email
  };
}
