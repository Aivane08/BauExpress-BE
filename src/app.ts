
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to BAUExpress API!",
    status: "Running",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "BAUExpress backend is working!",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Product routes
app.use("/api/products", productRoutes);

//Order routes
app.use("/api/orders", orderRoutes);

export default app;
