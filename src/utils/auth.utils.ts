import bcrypt from "bcryptjs";
import jwt, { SignOptions, JwtPayload } from "jsonwebtoken";
import { prisma } from "../config/prisma";
import { JWT_SECRET, JWT_REFRESH_SECRET } from "../config/env";

const jwtSecret = JWT_SECRET as string;
const jwtRefreshSecret = JWT_REFRESH_SECRET as string;

type ExpiresIn = `${number}${"s" | "m" | "h" | "d"}` | number;

export const signJwt = (payload: object, expiresIn: ExpiresIn = "15m"): string => {
  return jwt.sign(payload, jwtSecret, { expiresIn: expiresIn as any });
};

export const signRefreshJwt = (payload: object, expiresIn: ExpiresIn = "30d"): string => {
  return jwt.sign(payload, jwtRefreshSecret, { expiresIn: expiresIn as any });
};

export const verifyJwt = (token: string): string | JwtPayload => {
  return jwt.verify(token, jwtSecret);
};

export const verifyRefreshJwt = (token: string): string | JwtPayload => {
  return jwt.verify(token, jwtRefreshSecret);
};

export const hashPassword = async (password: string) => bcrypt.hash(password, 10);
export const comparePassword = async (password: string, hash: string) => bcrypt.compare(password, hash);

export async function createSession(
  userId: string,
  refreshToken: string,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.session.create({
    data: {
      userId,
      refreshToken,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
    },
  });
}


export async function deleteSession(refreshToken: string) {
  return prisma.session.deleteMany({ where: { refreshToken } });
}

export async function deleteUserSessions(userId: string) {
  return prisma.session.deleteMany({ where: { userId } });
}
