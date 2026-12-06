import { JwtPayload } from "jsonwebtoken";
import { pool } from "../../config/db";
import { IEvent } from "./event.interface";

const createEvent = async (payload: IEvent) => {
    const { title, description, category, date, location, total_seats, available_seats, price, organizer_id } = payload;

    const result = await pool.query(`INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES($1, $2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);

    return result.rows[0];
};

const getAllEvents = async (search: string) => {

    let sql = (`SELECT * FROM events`);
    let params: any[] = [];

    if (search) {
        sql = `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1`;
        params = [`%${search}%`];
    }


    const result = await pool.query(sql, params);

    return result.rows;
}



const getSingleEventById = async (id: number) => {
    // const idAvailable = await pool.query(`SELECT FROM events WHERE id = $1 `, [id]);

    if (!Number.isInteger(id) || id <= 0) {
        const error = new Error("Invalid Event id");
        error.statusCode = 400;
        throw error;
    }


    const result = await pool.query(
        `SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer,
      e.created_at,
      e.updated_at
    FROM events e
    INNER JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
    `,
        [id]
    );

    if (!result.rows[0]) {
        const error = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    return result.rows[0] ?? null;
};

// const updateEventById = async (id: string, payload: Partial<IEvent>) => {
//     const { title, description, category, date, location, total_seats, available_seats, price, organizer_id } = payload;

//     const result = await pool.query(
//         `
//   UPDATE events
//   SET
//     title = COALESCE($1, title),
//     description = COALESCE($2, description),
//     category = COALESCE($3, category),
//     date = COALESCE($4, date),
//     location = COALESCE($5, location),
//     total_seats = COALESCE($6, total_seats),
//     available_seats = COALESCE($7, available_seats),
//     price = COALESCE($8, price)
//   WHERE id = $9
//   RETURNING *
//   `,
//         [title ?? null,
//         description ?? null,
//         category ?? null,
//         date ?? null, location ?? null,
//         total_seats ?? null,
//         available_seats ?? null,
//         price ?? null, id]
//     );

//     return result.rows[0]
// }


const updateEventById = async (id: number, currentUser: JwtPayload, payload: Partial<IEvent>) => {
    const eventId = Number(id);

    if (!Number.isInteger(id) || id <= 0) {
        const error = new Error("Invalid Event id");
        error.statusCode = 400;
        throw error;
    };

    const eventsByOrganizer = await pool.query(
        `SELECT * FROM events WHERE organizer_id = $1`,
        [currentUser?.id]
    );


    if (currentUser?.id !== eventsByOrganizer.rows[0]?.organizer_id) {
        const error = new Error("Event created by other.You can only update your event.");
        error.statusCode = 403;
        throw error;
    }


    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    } = payload;

    const hasAtLeastOneField = [
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
    ].some((value) => value !== undefined);

    if (!hasAtLeastOneField) {
        throw new Error("At least one updatable field is required");
    }

    const currentResult = await pool.query(
        `SELECT total_seats, available_seats FROM events WHERE id = $1`,
        [eventId]
    );

    const currentEvent = currentResult.rows[0];
    if (!currentEvent) {
        return null;
    }

    let nextAvailableSeats = currentEvent.available_seats;

    if (total_seats !== undefined) {
        const bookedSeats = currentEvent.total_seats - currentEvent.available_seats;
        nextAvailableSeats = total_seats - bookedSeats;

        if (nextAvailableSeats < 0) {
            throw new Error(
                `Cannot set total_seats to ${total_seats}; ${bookedSeats} seats are already booked`
            );
        }
    }

    const result = await pool.query(
        `
    UPDATE events
    SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = $7,
      price = COALESCE($8, price)
    WHERE id = $9
    RETURNING *
    `,
        [
            title ?? null,
            description ?? null,
            category ?? null,
            date ?? null,
            location ?? null,
            total_seats ?? null,
            nextAvailableSeats,
            price ?? null,
            eventId,
        ]
    );

    return result.rows[0] ?? null;
};


const deleteEventById = async (id: Number, currentUser: JwtPayload) => {

    const eventId = Number(id);

    if (!Number.isInteger(id)) {
        const error = new Error("Invalid Event id");
        error.statusCode = 400;
        throw error;
    };

    const eventsByOrganizer = await pool.query(
        `SELECT * FROM events WHERE organizer_id = $1`,
        [currentUser?.id]
    );

    const eventsByID = await pool.query(
        `SELECT * FROM events WHERE id = $1`,
        [eventId]
    );

    if (!eventsByID.rows[0]) {
        const error = new Error("event not found");
        error.statusCode = 404;
        throw error;
    }


    if (currentUser?.id !== eventsByOrganizer.rows[0]?.organizer_id) {
        const error = new Error("Event created by other.You can only delete your event.");
        error.statusCode = 403;
        throw error;
    }
    const result = await pool.query(`DELETE FROM events WHERE id = $1 RETURNING *`, [eventId]);

    return result.rows[0];
}


export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEventById,
    updateEventById,
    deleteEventById
}