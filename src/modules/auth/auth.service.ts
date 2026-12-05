import { pool } from "../../config/db";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { IUser } from "./auth.interface";

const signUp = async (payload: IUser) => {
    const { name, email, password, role } = payload;


    if (payload.role === undefined || payload.role === null) {
        payload.role = 'attendee';
    }

    if (payload.role === "attendee" || payload.role === "organizer") {
        payload.role = payload.role;
    }


    const hashedPassword = await passwordHelpers.hashPassword(password);

    const result = await pool.query(
        `INSERT INTO users (name, email, password, role) VALUES($1,$2,$3,$4) RETURNING id,name, email, role, created_at,updated_at`,
        [name, email, hashedPassword, payload.role]
    );

    return result.rows[0];
};

const isValidEmail = (email: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const login = async (email: string, password: string) => {

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password.trim() ||
        !isValidEmail(email.trim())
    ) {
        const error = new Error("Invalid Email or password");
        error.statusCode = 400;
        throw error;
    }

    const isUserExists = await pool.query<IUser>(
        `SELECT * FROM users WHERE email=$1`,
        [email]
    );

    const user = isUserExists.rows[0];

    if (!user) {
        const error = new Error("Invalid Email or password");
        error.statusCode = 401;
        throw error;
    }

    const isPasswordMatch = await passwordHelpers.compareHash(
        password,
        user.password
    );

    if (!isPasswordMatch) {
        const error = new Error("Invalid Email or password");
        error.statusCode = 401;
        throw error;
    }

    console.log(user)

    const token = jwtHelpers.generateToken({
        id: user.id,
        email: user.email,
        role: user.role
    });

    const { password: _, created_at, updated_at, ...safeUser } = user;

    return { token, user: safeUser };

    // return { token, user }
};

export const authService = {
    signUp,
    login
}