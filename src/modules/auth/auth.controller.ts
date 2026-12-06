import { RequestHandler } from "express";
import { authService } from "./auth.service";


const signup: RequestHandler = async (req, res, next) => {
    try {

        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required",
                data: null,
            });
        }
        const result = await authService.signUp(req.body)

        res.send({
            success: true,
            message: "User registered successfully",
            data: result
        })

    } catch (error: unknown) {
        // res.send({
        //     success: false,
        //     message: error instanceof Error ? error.message : "Something went wrong",
        //     data: error
        // })
        next(error);
    }
};

const login: RequestHandler = async (req, res, next) => {
    try {

        const { email, password } = req.body;

        

        const { token, user } = await authService.login(email, password);

        res.send({
            success: true,
            message: "Login successful",
            data: { token, user }
        })

    } catch (error: unknown) {
        res.send({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
            data: error
        })
    }
}

export const authController = {
    signup,
    login
}