const cron = require('node-cron');
const db = require('../config/db');
const emailService = require('./emailService');

class ReminderService {
  constructor() {
    this.isRunning = false;
  }

  // Start the reminder scheduler
  start() {
    if (this.isRunning) {
      console.log('Reminder service is already running');
      return;
    }

    // Run every hour to check for events starting in 24 hours, 6 hours, and 1 hour
    cron.schedule('0 * * * *', async () => {
      try {
        await this.sendReminders();
      } catch (error) {
        console.error('Error in reminder scheduler:', error);
      }
    });

    this.isRunning = true;
    console.log('Reminder service started - will check for events every hour');
  }

  // Send reminders for upcoming events
  async sendReminders() {
    try {
      await this.ensureReminderTable();

      // Get events starting in 24 hours
      const events24h = await this.getUpcomingEvents(24);
      await this.sendRemindersForEvents(events24h, 24);

      // Get events starting in 6 hours
      const events6h = await this.getUpcomingEvents(6);
      await this.sendRemindersForEvents(events6h, 6);

      // Get events starting in 1 hour
      const events1h = await this.getUpcomingEvents(1);
      await this.sendRemindersForEvents(events1h, 1);

    } catch (error) {
      console.error('Error sending reminders:', error);
    }
  }

  async ensureReminderTable() {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS event_reminders_sent (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        reminder_hours INT NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_event_reminders_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        UNIQUE KEY uniq_booking_reminder_hours (booking_id, reminder_hours),
        INDEX idx_event_reminders_sent_at (sent_at)
      )
    `);
  }

  // Get events starting within the specified hours
  async getUpcomingEvents(hoursAhead) {
    const query = `
      SELECT e.id, e.title, e.date, e.venue, e.description
      FROM events e
      WHERE e.date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL ? HOUR)
      AND e.date > NOW()
    `;

    const [events] = await db.execute(query, [hoursAhead]);
    return events;
  }

  // Send reminders for a list of events
  async sendRemindersForEvents(events, hoursUntilEvent) {
    for (const event of events) {
      try {
        // Get all confirmed bookings for this event
        const bookingsQuery = `
          SELECT b.id, b.user_id, u.name, u.email
          FROM bookings b
          INNER JOIN users u ON u.id = b.user_id
          LEFT JOIN event_reminders_sent ers
            ON ers.booking_id = b.id AND ers.reminder_hours = ?
          WHERE b.event_id = ? AND b.status = 'confirmed'
            AND ers.id IS NULL
        `;

        const [bookings] = await db.execute(bookingsQuery, [hoursUntilEvent, event.id]);

        // Send reminder to each user
        for (const booking of bookings) {
          try {
            await emailService.sendEventReminder(
              { name: booking.name, email: booking.email },
              event,
              hoursUntilEvent
            );
            await db.execute(
              'INSERT IGNORE INTO event_reminders_sent (booking_id, reminder_hours) VALUES (?, ?)',
              [booking.id, hoursUntilEvent]
            );
            console.log(`Reminder sent to ${booking.email} for event ${event.title} (${hoursUntilEvent}h)`);
          } catch (emailError) {
            console.error(`Failed to send reminder to ${booking.email}:`, emailError);
          }
        }
      } catch (error) {
        console.error(`Error processing reminders for event ${event.id}:`, error);
      }
    }
  }

  // Manually trigger reminders for testing
  async sendTestReminders(hoursAhead = 24) {
    try {
      const events = await this.getUpcomingEvents(hoursAhead);
      await this.sendRemindersForEvents(events, hoursAhead);
      return { success: true, eventsCount: events.length };
    } catch (error) {
      console.error('Error sending test reminders:', error);
      throw error;
    }
  }

  // Stop the reminder service
  stop() {
    // Note: cron jobs will continue running, but we mark as stopped
    this.isRunning = false;
    console.log('Reminder service stopped');
  }
}

module.exports = new ReminderService();
