import { Router } from "express";
import { eventController } from "./event.controller";

const eventRouter = Router();

eventRouter.post("/", eventController.createEvent);
eventRouter.get("/", eventController.getAllEvents);



export default eventRouter;