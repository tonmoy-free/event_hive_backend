import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const bookingRouter = Router();

bookingRouter.post("/",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles('attendee', 'organizer'),
    bookingController.createBooking
);

bookingRouter.get("/",
    authMiddleware.verifyToken,
    bookingController.getUserBookingById
);

bookingRouter.patch("/:id/cancel",
    authMiddleware.verifyToken,
    bookingController.cancelBookingController
);

export default bookingRouter;