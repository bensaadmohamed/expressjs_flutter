import { Request, Response, NextFunction } from "express";
import { verifyJwt } from "../utils/auth.utils";
import { prisma } from "../config/prisma";

export interface AuthRequest extends Request {
  user?: any;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];
    const payload: any = verifyJwt(token);

    // Attach full user object to request
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        roles: true,
        provider: true,
      },
    });

    if (!user) return res.status(401).json({ message: "User not found" });

    req.user = user; // ✅ attach to request
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
