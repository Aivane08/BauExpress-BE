
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";
import { generateToken } from "../utils/jwt.js";
import type { RegisterInput, LoginInput } from "../validators/auth.validator.js";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const publicUserSelect = {
  id: true,
  studentNo: true,
  firstName: true,
  middleName: true,
  lastName: true,
  email: true,
  campus: true,
  college: true,
  program: true,
  role: true,
  createdAt: true,
};

export async function registerUser(data: RegisterInput) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: data.email },
        { studentNo: data.studentNo },
      ],
    },
    select: { id: true },
  });

  if (existingUser) {
    throw new AuthError(
      "Email or student number is already registered.",
      409
    );
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        firstName: data.firstName,
        middleName: data.middleName || null,
        lastName: data.lastName,
        studentNo: data.studentNo,
        email: data.email,
        passwordHash,
        campus: data.campus,
        college: data.college || null,
        program: data.program || null,
        // Role is intentionally omitted.
        // Prisma assigns STUDENT by default.
      },
      select: publicUserSelect,
    });

    const token = generateToken({
      userId: user.id,
      role: user.role,
    });

    return { user, token };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AuthError(
        "Email or student number is already registered.",
        409
      );
    }

    throw error;
  }
}

export async function loginUser(data: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (!user) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const passwordMatches = await bcrypt.compare(
    data.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new AuthError("Invalid email or password.", 401);
  }

  const token = generateToken({
    userId: user.id,
    role: user.role,
  });

  const { passwordHash, ...publicUser } = user;

  return {
    user: publicUser,
    token,
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });

  if (!user) {
    throw new AuthError("User account not found.", 404);
  }

  return user;
}
