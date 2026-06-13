// src/utils/jwt.ts
import jwt from "jsonwebtoken";

const ACCESS_SECRET = process.env.JWT_SECRET!;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export const generateAccessToken = (payload: { userId: string }) => {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: "15m" }); // short lived
};

export const generateRefreshToken = (payload: { userId: string }) => {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: "7d" }); // long lived
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, ACCESS_SECRET) as { userId: string };
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, REFRESH_SECRET) as { userId: string };
};