import { NextFunction, RequestHandler, Request, Response } from "express";
import { jwtHelpers } from "../utils/jwtHelpers";
import { JwtPayload } from "jsonwebtoken";

const extractJwtToken = (authHeader: string): string | null => {
    const trimmed = authHeader.trim();
    if (!trimmed) return null;

    if (/^Bearer\s+/i.test(trimmed)) {
        const token = trimmed.replace(/^Bearer\s+/i, "").trim();
        return token || null;
    }

    if (trimmed.includes(" ")) {
        return null;
    }

    return trimmed;
};

const verifyToken: RequestHandler = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // if (!authHeader || !authHeader.startsWith("Bearer ")) {
    if (!authHeader) {
        return res.status(401).send({
            success: false,
            message: "Unauthorized access",
            data: null
        });
    }

    const token = extractJwtToken(authHeader);
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token",
            data: null,
        });
    }

    try {

        const decoded = jwtHelpers.verifyToken(token);
        // console.log(decoded, "its come from decoded")

        req.user = decoded as JwtPayload;
        next();
        console.log(req.user, "its come from req.user")
    } catch (error: unknown) {
        res.status(401).send({
            success: false,
            message: error instanceof Error ? error.message : "Invalid or expired token",
            data: error
        })
    }
};

const authorizedRoles = (...roles: string[]) => {

    return (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized access",
                    data: null,
                });
            }

            if (!roles.includes(req.user.role)) {
                const error = new Error("Forbidden: You don't have access.ssss");
                error.statusCode = 403;
                throw error;
            }

            next();
        } catch (error) {
            const err = new Error("Authorization check failed");
            err.statusCode = 403;

            return next(err);
        }
    }


}


export const authMiddleware = {
    verifyToken,
    authorizedRoles
}

