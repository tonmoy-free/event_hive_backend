import { RequestHandler } from "express";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { pool } from "../../config/db";


const signup: RequestHandler = async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;

        const hashedPassword = await passwordHelpers.hashPassword(password);

        const result = await pool.query(
            `INSERT INTO users (name, email, password, role) VALUES($1,$2,$3,$4) RETURNING id,name, email, role, created_at,updated_at`,
            [name, email, hashedPassword, role]
        );

        res.send({
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })

    } catch (error: unknown) {
        res.send({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
            data: error
        })
    }
};

export const authController = {
    signup
}