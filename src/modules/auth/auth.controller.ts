import { RequestHandler } from "express";
import { authService } from "./auth.service";


const signup: RequestHandler = async (req, res, next) => {
    try {
        const result = await authService.signUp(req.body)

        res.send({
            success: true,
            message: "User registered successfully",
            data: result
        })

    } catch (error: unknown) {
        res.send({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
            data: error
        })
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