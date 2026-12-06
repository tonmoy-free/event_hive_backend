import { RequestHandler } from "express";
import { bookingService } from "./booking.service";
import { JwtPayload } from "jsonwebtoken";

const createBooking: RequestHandler = async (req, res, next) => {
    try {
        const currentUser = req?.user;
        const result = await bookingService.createBooking(req.body, currentUser as JwtPayload);

        res.status(200).send({
            success: true,
            message: "Tickets booked successfully",
            data: result
        })

    } catch (error: unknown) {
        next(error);
    }
}

export const bookingController = {
    createBooking
}