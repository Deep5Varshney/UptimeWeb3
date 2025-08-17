import jwt from 'jsonwebtoken';
import { JWT_PUBLIC_KEY } from './utils/config.js';

export function authMiddleware(req, res, next) {
  const authHeader = req.get("authorization");

  if (!authHeader) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  try {
    const decoded = jwt.verify(token, JWT_PUBLIC_KEY);
    console.log(decoded);

    if (!decoded || !decoded.sub) {
      return res.status(401).json({ error: "unauthorized" });
    }

    req.userId = decoded.sub;
    next();
  } catch (err) {
    console.error("JWT verification failed:", err);
    return res.status(401).json({ error: "invalid token" });
  }
}
