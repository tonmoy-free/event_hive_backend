import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const eventRouter = Router();

eventRouter.post("/",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles("organizer"),
    eventController.createEvent
);

eventRouter.get("/",
    authMiddleware.verifyToken,
    eventController.getAllEvents
);

eventRouter.get("/:id",
    eventController.getSingleEventById
);

eventRouter.patch("/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles('organizer'),
    eventController.updateEventById
);

eventRouter.delete("/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizedRoles('organizer'),
    eventController.deleteEventById
);



export default eventRouter;