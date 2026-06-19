import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const EXPIRES = "7d";
const isProd = process.env.NODE_ENV === "production";

export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);

export const signToken = (user) =>
  jwt.sign({ id: Number(user.id), email: user.email }, SECRET, { expiresIn: EXPIRES });

const COOKIE = "sm_session";

// Кладём JWT в httpOnly-cookie (JS не имеет к ней доступа → защита от XSS-кражи).
export function setAuthCookie(res, token) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: isProd,                       // по HTTPS только в продакшене
    sameSite: isProd ? "none" : "lax",    // none нужен для кросс-доменного фронта
    maxAge: 7 * 24 * 60 * 60 * 1000,      // 7 дней
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE, { httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax" });
}

// Middleware: токен берём из cookie ИЛИ из заголовка Authorization (fallback).
export function requireAuth(req, res, next) {
  const fromCookie = req.cookies?.[COOKIE];
  const header = req.headers.authorization || "";
  const fromHeader = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = fromCookie || fromHeader;
  if (!token) return res.status(401).json({ error: "Not authorized" });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Session expired, please log in again" });
  }
}

export const genCode = () => String(Math.floor(100000 + Math.random() * 900000)); // 6 цифр
