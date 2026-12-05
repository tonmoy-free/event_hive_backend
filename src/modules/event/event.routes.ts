import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const eventRouter = Router();

eventRouter.post("/", eventController.createEvent);
eventRouter.get("/", authMiddleware.verifyToken, authMiddleware.authorizedRoles("attendee"), eventController.getAllEvents);
eventRouter.get("/:id", eventController.getSingleEventById);
eventRouter.patch("/:id", eventController.updateEventById);
eventRouter.delete("/:id", eventController.deleteEventById);



export default eventRouter;