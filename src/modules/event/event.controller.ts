import { RequestHandler } from "express";
import { eventService } from "./event.service";

const createEvent: RequestHandler = async (req, res, next) => {
    try {
        const result = await eventService.createEvent(req.body);

        res.send({
            success: true,
            message: "Event created successfully",
            data: result
        })

    } catch (error: unknown) {
        res.send({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
            data: error
        })
        // next(error);
    }
};

const getAllEvents: RequestHandler = async (req, res, next) => {
    try {
        const result = await eventService.getAllEvents(req.query.search as string);

        res.send({
            success: true,
            message: "Events retrieved successfully",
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

const getSingleEventById: RequestHandler = async (req, res, next) => {
    try {
        const result = await eventService.getSingleEventById(req.params.id as string as unknown as number);

        res.send({
            success: true,
            message: "Event retrieved successfully",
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


const updateEventById: RequestHandler = async (req, res, next) => {
    try {
        const result = await eventService.updateEventById(req.params.id as string, req.body);

        res.send({
            success: true,
            message: "Event updated successfully",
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


const deleteEventById: RequestHandler = async (req, res, next) => {
    try {
        const result = await eventService.deleteEventById(req.params.id as string);

        res.send({
            success: true,
            message: "Event deleted successfully",
            data: result
        })

    } catch (error: unknown) {
        res.send({
            success: false,
            message: error instanceof Error ? error.message : "Something went wrong",
            data: error
        })
    }
}

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEventById,
    updateEventById,
    deleteEventById
}