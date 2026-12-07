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
};

const getUserBookingById: RequestHandler = async (req, res, next) => {
    try {
        const currentUser = req?.user;
        const result = await bookingService.getUserBookingById(currentUser as JwtPayload);

        res.status(200).send({
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })

    } catch (error: unknown) {
        next(error);
    }
};


const cancelBookingController: RequestHandler = async (req, res, next) => {
    try {
        const cancelledBooking = await bookingService.cancelBooking(
            req.params.id as string,
            req.user as JwtPayload
        );

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: cancelledBooking,
        });
    } catch (error: unknown) {
        next(error);
    }
};

export const bookingController = {
    createBooking,
    getUserBookingById,
    cancelBookingController
}