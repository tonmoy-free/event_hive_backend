import { JwtPayload } from "jsonwebtoken";
import { pool } from "../../config/db";
import { IBooking } from "./booking.interface";
import { eventPassedDate } from "../../utils/eventPassedDate";


const createBooking = async (payload: IBooking, currentUser: JwtPayload) => {

    const { event_id, tickets_booked } = payload;

    const event = await pool.query(
        `SELECT * FROM events WHERE id = $1`,
        [event_id]
    );

    if (!event.rows[0]) {
        const error = new Error("event not found");
        error.statusCode = 404;
        throw error;
    }

    // console.log(event.rows[0].organizer_id, "this  is organizer id")
    // console.log(currentUser.id, "login user id")
    if (currentUser.id === event.rows[0].organizer_id) {
        const error = new Error("organizers cannot book their own events.");
        error.statusCode = 403;
        throw error;
    }

    if (eventPassedDate.isEventDatePassed(event.rows[0].date)) {
        const error = new Error("Cannot book tickets because the event date has already passed");
        error.statusCode = 400;
        throw error;
    }

    // console.log(event.rows[0].available_seats, tickets_booked, "available seats")

    if (event.rows[0].available_seats < tickets_booked) {
        if (event.rows[0].available_seats === 0) {
            const error = new Error("Event is sold out. No seats available");
            error.statusCode = 400;
            throw error;
        } else {
            const error = new Error(`Insufficient seats. Only ${event.rows[0].available_seats} seat(s) available`);
            error.statusCode = 400;
            throw error;

        }
    }

    // const todayDate = new Date().getTime();
    // console.log(todayDate, "Today date")
    const totalPrice = Number(event.rows[0].price) * Number(tickets_booked);



    console.log(totalPrice, "total price")
    const confirmed = 'confirmed';

    const result = await pool.query(`INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
        )
         VALUES($1, $2, $3, $4, $5)
          RETURNING *`,
        [event_id, currentUser.id, tickets_booked, totalPrice, confirmed]);

    const updateAvailableSeats = await pool.query(`
  UPDATE events
  SET available_seats = available_seats - $1,
      updated_at = NOW()
  WHERE id = $2 AND available_seats >= $1
  RETURNING id, available_seats
  `, [tickets_booked, event_id]
    );

    return result.rows[0];
};


const getUserBookingById = async (currentUser: JwtPayload) => {

    const attendeeId = Number(currentUser.id);

    const result = await pool.query(
        `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    INNER JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
        [attendeeId]
    );

    return result.rows;
};



const cancelBooking = async (
    bookingIdParam: string | number,
    currentUser: JwtPayload
) => {
    const bookingId = Number(bookingIdParam);
    const userId = Number(currentUser.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        const error = new Error("Invalid booking id");
        error.statusCode = 404;
        throw error;
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. বুকিং ও সংশ্লিষ্ট ইভেন্টের তথ্য আনা (বুকিং রো লক করা)
        const bookingResult = await client.query<{
            id: number;
            event_id: number;
            attendee_id: number;
            tickets_booked: number;
            total_price: string;
            status: string;
            created_at: Date;
            updated_at: Date;
            event_date: Date | string;
        }>(
            `
      SELECT
        b.id,
        b.event_id,
        b.attendee_id,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at,
        b.updated_at,
        e.date AS event_date
      FROM bookings b
      INNER JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
            [bookingId]
        );

        const booking = bookingResult.rows[0];

        if (!booking) {
            const error = new Error("Booking not found");
            error.statusCode = 404;
            throw error;
        }


        if (Number(booking.attendee_id) !== userId) {
            const error = new Error("You are not authorized to cancel this booking");
            error.statusCode = 403;
            throw error;
        }

        if (booking.status === "cancelled") {
            const error = new Error("Booking is already cancelled");
            error.statusCode = 409;
            throw error;
        }

        if (eventPassedDate.isEventDatePassed(booking.event_date)) {
            const error = new Error("Cannot cancel booking because the event date has already passed");
            error.statusCode = 400;
            throw error;
        }


        const updatedBookingResult = await client.query(
            `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status,
        created_at,
        updated_at
      `,
            [bookingId]
        );

        await client.query(
            `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
      `,
            [booking.tickets_booked, booking.event_id]
        );

        await client.query("COMMIT");

        return updatedBookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingService = {
    createBooking,
    getUserBookingById,
    cancelBooking
}