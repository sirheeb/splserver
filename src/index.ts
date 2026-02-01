import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDb } from "./db.js";
import { generalLimiter } from "./middleware/rateLimit.js";
import referralRoutes from "./routes/referral.js";

const app = express();
const PORT = parseInt(process.env.PORT || "3001", 10);

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(generalLimiter);

app.use("/api/referral", referralRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function start() {
  await connectDb();
  app.listen(PORT, () => {
    console.log(`Referral server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
