
import jwt from "jsonwebtoken";

export interface AuthTokenPayload {
  userId: string;
  role: "STUDENT" | "STAFF";
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
}

export function generateToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: "1d",
  });
}

export function verifyToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret());

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    (decoded.role !== "STUDENT" && decoded.role !== "STAFF")
  ) {
    throw new Error("Invalid authentication token");
  }

  return {
    userId: decoded.userId,
    role: decoded.role,
  };
}
