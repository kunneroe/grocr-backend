import { Request, Response, NextFunction } from "express";
import { verifyRefreshToken } from "../utils/jwt";
import { prisma } from "../prisma/client";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized: Missing or invalid token" });
    }

    const token = authHeader.split(" ")[1];
    const payload = verifyRefreshToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Unauthorized: User not found or inactive" });
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    req.user = userWithoutPassword;

    next();
  } catch (_error) {
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};
