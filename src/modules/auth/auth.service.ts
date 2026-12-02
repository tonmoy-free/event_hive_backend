import { pool } from "../../config/db";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { IUser } from "./auth.interface";

const signUp = async (payload: IUser) => {
    const { name, email, password, role } = payload;
    const hashedPassword = await passwordHelpers.hashPassword(password);

    const result = await pool.query(
        `INSERT INTO users (name, email, password, role) VALUES($1,$2,$3,$4) RETURNING id,name, email, role, created_at,updated_at`,
        [name, email, hashedPassword, role]
    );

    return result.rows[0];
};

const login = async (email: string, password: string) => {

    const isUserExists = await pool.query<IUser>(
        `SELECT * FROM users WHERE email=$1`,
        [email]
    );

    const user = isUserExists.rows[0];

    if (!user || !passwordHelpers.compareHash(password, user.password)) {
        const error = new Error("Invalid Email or password");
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