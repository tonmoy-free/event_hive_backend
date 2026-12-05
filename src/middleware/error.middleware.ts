import { NextFunction, Request, Response } from "express";

const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {

    let statusCode = err.statusCode ?? 500;
    let message = err.message ?? "Internal server error.";
    let errDetails = err;

    if (err.code === "23505") {
        message = "Duplicate email";
        statusCode = 409;
    }

    res.status(statusCode).send({
        success: false,
        message: message,
        error: errDetails
    })
};


export default globalErrorHandler;
