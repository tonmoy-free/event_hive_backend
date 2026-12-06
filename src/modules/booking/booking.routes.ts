import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const bookingRouter = Router();

bookingRouter.post("/",
    authMiddleware.verifyToken,
    bookingController.createBooking
)

export default bookingRouter;