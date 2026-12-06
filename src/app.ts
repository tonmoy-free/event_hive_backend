import express from 'express';
import cors from 'cors';
import authRouter from './modules/auth/auth.routes';
import eventRouter from './modules/event/event.routes';
import globalErrorHandler from './middleware/error.middleware';
import bookingRouter from './modules/booking/booking.routes';

const app = express();
app.use(cors({ origin: "http://localhost:3000/" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get('/', (req, res) => {
    res.send({ message: 'Hello World!' })
})

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
})

app.use(globalErrorHandler);


export default app;