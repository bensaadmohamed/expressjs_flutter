import { prisma } from "../config/prisma";
import {
  hashPassword,
  comparePassword,
  signJwt,
  signRefreshJwt,
  createSession,
  deleteSession,
} from "../utils/auth.utils";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const authService = {
  async register(email: string, password: string, name?: string) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error("Email already registered");

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, name, hashedPassword, provider: "local" },
    });

    const accessToken = signJwt({ id: user.id, email: user.email });
    const refreshToken = signRefreshJwt({ id: user.id });
    await createSession(user.id, refreshToken);

    return { user, accessToken, refreshToken };
  },

  async login(email: string, password: string, meta?: { ip?: string; userAgent?: string }) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.hashedPassword) throw new Error("Invalid credentials");

    const valid = await comparePassword(password, user.hashedPassword);
    if (!valid) throw new Error("Invalid credentials");

    const accessToken = signJwt({ id: user.id, email: user.email });
    const refreshToken = signRefreshJwt({ id: user.id });
    await createSession(user.id, refreshToken, meta);

    return { user, accessToken, refreshToken };
  },

  async googleLogin(idToken: string, meta?: { ip?: string; userAgent?: string }) {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload) throw new Error("Invalid Google token");

    const { email, name, picture, sub } = payload;
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: email!,
          name: name || "Google User",
          avatar: picture,
          provider: "google",
          providerId: sub,
        },
      });
    }

    const accessToken = signJwt({ id: user.id, email: user.email });
    const refreshToken = signRefreshJwt({ id: user.id });
    await createSession(user.id, refreshToken, meta);

    return { user, accessToken, refreshToken };
  },

  async refreshToken(oldRefreshToken: string, meta?: { ip?: string; userAgent?: string }) {
    const session = await prisma.session.findFirst({ where: { refreshToken: oldRefreshToken } });
    if (!session) throw new Error("Invalid refresh token");

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) throw new Error("User not found");

    const newAccessToken = signJwt({ id: user.id, email: user.email });
    const newRefreshToken = signRefreshJwt({ id: user.id });

    // Rotate token: delete old, save new
    await deleteSession(oldRefreshToken);
    await createSession(user.id, newRefreshToken, meta);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  },

  async logout(refreshToken: string) {
    await deleteSession(refreshToken);
  },
};
