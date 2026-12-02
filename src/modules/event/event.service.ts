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
    const result = await pool.query(`SELECT * FROM events WHERE id =$1 `, [id]);

    return result.rows[0];
}

export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEventById
}