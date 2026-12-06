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

export const bookingService = {
    createBooking
}