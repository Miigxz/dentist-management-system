import "dotenv/config";
import express from "express";
import rateLimiter from "./middleware/rateLimiter.js";
import cors from "cors";
import path from "path";
import dashboardRouter from "./routes/dashboard.js";
import authRouter from "./routes/auth.js";
import patientsRouter from "./routes/patients.js";
import appointmentsRouter from "./routes/appointments.js";
import filesRouter from "./routes/files.js";
import servicesRouter from "./routes/services.js";

const app = express();
const port = process.env.PORT || 5001;
const __dirname = path.resolve();
const configuredOrigins = (process.env.WEB_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = [
  ...new Set([
    "http://localhost:5173",
    ...configuredOrigins,
  ]),
];

//middleware -----------------------
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(rateLimiter);
// ---------------------------------

// Routes --------------------------
app.use("/api/dashboard", dashboardRouter);
app.use("/api/auth", authRouter);
app.use("/api/patients", patientsRouter);
app.use("/api/appointments", appointmentsRouter);
app.use("/api/files", filesRouter);
app.use("/api/services", servicesRouter);
// ---------------------------------

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

app.listen(port, () => {
  console.log("server started on port " + port);
});
