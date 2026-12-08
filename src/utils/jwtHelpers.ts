import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import config from "../config";

const generateToken = (payload: JwtPayload) => {
    return jwt.sign(payload, config.jwt_secret as string, {
        // expiresIn: "1D",
        // expiresIn: (config.jwt_expires_in || "7d") as SignOptions["expiresIn"],
    })
};

const verifyToken = (token: string) => {
    return jwt.verify(token, config.jwt_secret as string);
};


export const jwtHelpers = {
    generateToken,
    verifyToken
}