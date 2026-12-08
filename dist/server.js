
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.routes.ts
import { Router } from "express";

// src/config/db.ts
import pg from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT,
  nodeEnv: process.env.NODE_ENV,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/config/db.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: config_default.connection_string
});

// src/utils/jwtHelpers.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  return jwt.sign(payload, config_default.jwt_secret, {
    // expiresIn: "1D",
    // expiresIn: (config.jwt_expires_in || "7d") as SignOptions["expiresIn"],
  });
};
var verifyToken = (token) => {
  return jwt.verify(token, config_default.jwt_secret);
};
var jwtHelpers = {
  generateToken,
  verifyToken
};

// src/utils/passwordHelpers.ts
import bcrypt from "bcryptjs";
var hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, 10);
};
var compareHash = async (plainPassword, hashPassword2) => {
  return await bcrypt.compare(plainPassword, hashPassword2);
};
var passwordHelpers = {
  hashPassword,
  compareHash
};

// src/modules/auth/auth.service.ts
var signUp = async (payload) => {
  const { name, email, password, role } = payload;
  if (payload.role === void 0 || payload.role === null) {
    payload.role = "attendee";
  }
  if (payload.role === "attendee" || payload.role === "organizer") {
    payload.role = payload.role;
  }
  const hashedPassword = await passwordHelpers.hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role) VALUES($1,$2,$3,$4) RETURNING id,name, email, role, created_at,updated_at`,
    [name, email, hashedPassword, payload.role]
  );
  return result.rows[0];
};
var isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
var login = async (email, password) => {
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password.trim() || !isValidEmail(email.trim())) {
    const error = new Error("Invalid Email or password");
    error.statusCode = 400;
    throw error;
  }
  const isUserExists = await pool.query(
    `SELECT * FROM users WHERE email=$1`,
    [email]
  );
  const user = isUserExists.rows[0];
  if (!user) {
    const error = new Error("Invalid Email or password");
    error.statusCode = 401;
    throw error;
  }
  const isPasswordMatch = await passwordHelpers.compareHash(
    password,
    user.password
  );
  if (!isPasswordMatch) {
    const error = new Error("Invalid Email or password");
    error.statusCode = 401;
    throw error;
  }
  console.log(user);
  const token = jwtHelpers.generateToken({
    id: user.id,
    email: user.email,
    role: user.role
  });
  const { password: _, created_at, updated_at, ...safeUser } = user;
  return { token, user: safeUser };
};
var authService = {
  signUp,
  login
};

// src/modules/auth/auth.controller.ts
var signup = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
        data: null
      });
    }
    const result = await authService.signUp(req.body);
    res.send({
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var login2 = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { token, user } = await authService.login(email, password);
    res.send({
      success: true,
      message: "Login successful",
      data: { token, user }
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var authController = {
  signup,
  login: login2
};

// src/modules/auth/auth.routes.ts
var authRouter = Router();
authRouter.post("/signup", authController.signup);
authRouter.post("/login", authController.login);
var auth_routes_default = authRouter;

// src/modules/event/event.routes.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (payload) => {
  const { title, description, category, date, location, total_seats, available_seats, price, organizer_id } = payload;
  const result = await pool.query(`INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES($1, $2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);
  return result.rows[0];
};
var getAllEvents = async (search) => {
  let sql = `SELECT * FROM events`;
  let params = [];
  if (search) {
    sql = `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1`;
    params = [`%${search}%`];
  }
  const result = await pool.query(sql, params);
  return result.rows;
};
var getSingleEventById = async (id) => {
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid Event id");
    error.statusCode = 400;
    throw error;
  }
  const result = await pool.query(
    `SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer,
      e.created_at,
      e.updated_at
    FROM events e
    INNER JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
    `,
    [id]
  );
  if (!result.rows[0]) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  return result.rows[0] ?? null;
};
var updateEventById = async (id, currentUser, payload) => {
  const eventId = Number(id);
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid Event id");
    error.statusCode = 400;
    throw error;
  }
  ;
  const eventsByOrganizer = await pool.query(
    `SELECT * FROM events WHERE organizer_id = $1`,
    [currentUser?.id]
  );
  if (currentUser?.id !== eventsByOrganizer.rows[0]?.organizer_id) {
    const error = new Error("Event created by other.You can only update your event.");
    error.statusCode = 403;
    throw error;
  }
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const hasAtLeastOneField = [
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  ].some((value) => value !== void 0);
  if (!hasAtLeastOneField) {
    throw new Error("At least one updatable field is required");
  }
  const currentResult = await pool.query(
    `SELECT total_seats, available_seats FROM events WHERE id = $1`,
    [eventId]
  );
  const currentEvent = currentResult.rows[0];
  if (!currentEvent) {
    return null;
  }
  let nextAvailableSeats = currentEvent.available_seats;
  if (total_seats !== void 0) {
    const bookedSeats = currentEvent.total_seats - currentEvent.available_seats;
    nextAvailableSeats = total_seats - bookedSeats;
    if (nextAvailableSeats < 0) {
      throw new Error(
        `Cannot set total_seats to ${total_seats}; ${bookedSeats} seats are already booked`
      );
    }
  }
  const result = await pool.query(
    `
    UPDATE events
    SET
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = $7,
      price = COALESCE($8, price)
    WHERE id = $9
    RETURNING *
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      nextAvailableSeats,
      price ?? null,
      eventId
    ]
  );
  return result.rows[0] ?? null;
};
var deleteEventById = async (id, currentUser) => {
  const eventId = Number(id);
  if (!Number.isInteger(id)) {
    const error = new Error("Invalid Event id");
    error.statusCode = 400;
    throw error;
  }
  ;
  const eventsByOrganizer = await pool.query(
    `SELECT * FROM events WHERE organizer_id = $1`,
    [currentUser?.id]
  );
  const eventsByID = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [eventId]
  );
  if (!eventsByID.rows[0]) {
    const error = new Error("event not found");
    error.statusCode = 404;
    throw error;
  }
  if (currentUser?.id !== eventsByOrganizer.rows[0]?.organizer_id) {
    const error = new Error("Event created by other.You can only delete your event.");
    error.statusCode = 403;
    throw error;
  }
  const result = await pool.query(`DELETE FROM events WHERE id = $1 RETURNING *`, [eventId]);
  return result.rows[0];
};
var eventService = {
  createEvent,
  getAllEvents,
  getSingleEventById,
  updateEventById,
  deleteEventById
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.body);
    res.send({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var getAllEvents2 = async (req, res, next) => {
  try {
    const result = await eventService.getAllEvents(req.query.search);
    res.send({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var getSingleEventById2 = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const result = await eventService.getSingleEventById(eventId);
    res.send({
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var updateEventById2 = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const currentUser = req?.user;
    const result = await eventService.updateEventById(eventId, currentUser, req.body);
    res.send({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var deleteEventById2 = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const currentUser = req?.user;
    const result = await eventService.deleteEventById(eventId, currentUser);
    res.send({
      success: true,
      message: "Event deleted successfully",
      data: result
    });
  } catch (error) {
    res.send({
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
      data: error
    });
  }
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getSingleEventById: getSingleEventById2,
  updateEventById: updateEventById2,
  deleteEventById: deleteEventById2
};

// src/middleware/auth.middleware.ts
var extractJwtToken = (authHeader) => {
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
var verifyToken2 = async (req, res, next) => {
  const authHeader = req.headers.authorization;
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
      data: null
    });
  }
  try {
    const decoded = jwtHelpers.verifyToken(token);
    req.user = decoded;
    next();
    console.log(req.user, "its come from req.user");
  } catch (error) {
    res.status(401).send({
      success: false,
      message: error instanceof Error ? error.message : "Invalid or expired token",
      data: error
    });
  }
};
var authorizedRoles = (...roles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized access",
          data: null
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
  };
};
var authMiddleware = {
  verifyToken: verifyToken2,
  authorizedRoles
};

// src/modules/event/event.routes.ts
var eventRouter = Router2();
eventRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("organizer"),
  eventController.createEvent
);
eventRouter.get(
  "/",
  eventController.getAllEvents
);
eventRouter.get(
  "/:id",
  eventController.getSingleEventById
);
eventRouter.patch(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("organizer"),
  eventController.updateEventById
);
eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("organizer"),
  eventController.deleteEventById
);
var event_routes_default = eventRouter;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode ?? 500;
  let message = err.message ?? "Internal server error.";
  let errDetails = err;
  if (err.code === "23505") {
    message = "Duplicate email";
    statusCode = 409;
  }
  res.status(statusCode).send({
    success: false,
    message,
    error: errDetails
  });
};
var error_middleware_default = globalErrorHandler;

// src/modules/booking/booking.routes.ts
import { Router as Router3 } from "express";

// src/utils/eventPassedDate.ts
var isEventDatePassed = (eventDate, now = /* @__PURE__ */ new Date()) => {
  const eventTime = new Date(eventDate).getTime();
  const currentTime = now.getTime();
  if (Number.isNaN(eventTime)) {
    const error = new Error("Invalid event date");
    error.statusCode = 400;
    throw error;
  }
  return eventTime < currentTime;
};
var isPastCalendarDayUTC = (eventDate, now = /* @__PURE__ */ new Date()) => {
  const eventMs = new Date(eventDate).getTime();
  if (Number.isNaN(eventMs)) {
    const error = new Error("Invalid event date");
    error.statusCode = 400;
    throw error;
  }
  const eventDay = new Date(eventMs).toISOString().slice(0, 10);
  const todayDay = now.toISOString().slice(0, 10);
  return eventDay < todayDay;
};
var eventPassedDate = {
  isEventDatePassed,
  isPastCalendarDayUTC
};

// src/modules/booking/booking.service.ts
var createBooking = async (payload, currentUser) => {
  const { event_id, tickets_booked } = payload;
  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id]
  );
  if (!event.rows[0]) {
    const error = new Error("event not found");
    error.statusCode = 404;
    throw error;
  }
  if (currentUser.id === event.rows[0].organizer_id) {
    const error = new Error("organizers cannot book their own events.");
    error.statusCode = 403;
    throw error;
  }
  if (eventPassedDate.isEventDatePassed(event.rows[0].date)) {
    const error = new Error("Cannot book tickets because the event date has already passed");
    error.statusCode = 400;
    throw error;
  }
  if (event.rows[0].available_seats < tickets_booked) {
    if (event.rows[0].available_seats === 0) {
      const error = new Error("Event is sold out. No seats available");
      error.statusCode = 400;
      throw error;
    } else {
      const error = new Error(`Insufficient seats. Only ${event.rows[0].available_seats} seat(s) available`);
      error.statusCode = 400;
      throw error;
    }
  }
  const totalPrice = Number(event.rows[0].price) * Number(tickets_booked);
  console.log(totalPrice, "total price");
  const confirmed = "confirmed";
  const result = await pool.query(
    `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
        )
         VALUES($1, $2, $3, $4, $5)
          RETURNING *`,
    [event_id, currentUser.id, tickets_booked, totalPrice, confirmed]
  );
  const updateAvailableSeats = await pool.query(
    `
  UPDATE events
  SET available_seats = available_seats - $1,
      updated_at = NOW()
  WHERE id = $2 AND available_seats >= $1
  RETURNING id, available_seats
  `,
    [tickets_booked, event_id]
  );
  return result.rows[0];
};
var getUserBookingById = async (currentUser) => {
  const attendeeId = Number(currentUser.id);
  const result = await pool.query(
    `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    INNER JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [attendeeId]
  );
  return result.rows;
};
var cancelBooking = async (bookingIdParam, currentUser) => {
  const bookingId = Number(bookingIdParam);
  const userId = Number(currentUser.id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    const error = new Error("Invalid booking id");
    error.statusCode = 404;
    throw error;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `
      SELECT
        b.id,
        b.event_id,
        b.attendee_id,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at,
        b.updated_at,
        e.date AS event_date
      FROM bookings b
      INNER JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
      [bookingId]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      const error = new Error("Booking not found");
      error.statusCode = 404;
      throw error;
    }
    if (Number(booking.attendee_id) !== userId) {
      const error = new Error("You are not authorized to cancel this booking");
      error.statusCode = 403;
      throw error;
    }
    if (booking.status === "cancelled") {
      const error = new Error("Booking is already cancelled");
      error.statusCode = 409;
      throw error;
    }
    if (eventPassedDate.isEventDatePassed(booking.event_date)) {
      const error = new Error("Cannot cancel booking because the event date has already passed");
      error.statusCode = 400;
      throw error;
    }
    const updatedBookingResult = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status,
        created_at,
        updated_at
      `,
      [bookingId]
    );
    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBooking,
  getUserBookingById,
  cancelBooking
};

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res, next) => {
  try {
    const currentUser = req?.user;
    const result = await bookingService.createBooking(req.body, currentUser);
    res.status(200).send({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getUserBookingById2 = async (req, res, next) => {
  try {
    const currentUser = req?.user;
    const result = await bookingService.getUserBookingById(currentUser);
    res.status(200).send({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var cancelBookingController = async (req, res, next) => {
  try {
    const cancelledBooking = await bookingService.cancelBooking(
      req.params.id,
      req.user
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: cancelledBooking
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBooking: createBooking2,
  getUserBookingById: getUserBookingById2,
  cancelBookingController
};

// src/modules/booking/booking.routes.ts
var bookingRouter = Router3();
bookingRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRoles("attendee", "organizer"),
  bookingController.createBooking
);
bookingRouter.get(
  "/",
  authMiddleware.verifyToken,
  bookingController.getUserBookingById
);
bookingRouter.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  bookingController.cancelBookingController
);
var booking_routes_default = bookingRouter;

// src/app.ts
var app = express();
app.use(cors({ origin: "http://localhost:3000/" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.send({ message: "Hello World!" });
});
app.use("/api/v1/auth", auth_routes_default);
app.use("/api/v1/events", event_routes_default);
app.use("/api/v1/bookings", booking_routes_default);
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});
app.use(error_middleware_default);
var app_default = app;

// src/config/initDb.ts
var createTableQuery = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(25) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description VARCHAR(300) NOT NULL,
  category VARCHAR(100) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location VARCHAR(255) NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  organizer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;
var initDatabase = async () => {
  await pool.query(createTableQuery);
  console.log("Database table created");
};

// src/server.ts
var startServer = async () => {
  try {
    const time = await pool.query("SELECT NOW()");
    console.log("Database connected successfully on:", time.rows[0].now);
    initDatabase();
    app_default.listen(config_default.port, () => {
      console.log(`Server listening on PORT: ${config_default.port}`);
    });
  } catch (error) {
    console.error("Failed to connect server", error);
  }
};
startServer();
//# sourceMappingURL=server.js.map