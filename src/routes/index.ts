import { Router } from "express";
import authRoutes from "./auth.routes";
// import userRoutes from "./user.routes";   // (optional future route)
// import postRoutes from "./post.routes";   // (optional future route)

const router = Router();

// Health check
router.get("/health", (req, res) => {
  res.json({ status: "ok", message: "API is running 🚀" });
});

// Versioned routes
router.use("/auth", authRoutes);
// router.use("/users", userRoutes);
// router.use("/posts", postRoutes);

export default router;
