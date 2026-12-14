
import type { Request, Response } from "express";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator.js";

import {
  AuthError,
  registerUser,
  loginUser,
  getCurrentUser,
} from "../services/auth.service.js";

function handleError(error: unknown, res: Response) {
  if (error instanceof AuthError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error("Authentication error:", error);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
}

export async function register(req: Request, res: Response) {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid registration information.",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await registerUser(validation.data);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function login(req: Request, res: Response) {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid login information.",
      errors: validation.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await loginUser(validation.data);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result,
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function me(req: Request, res: Response) {
  try {
    const user = await getCurrentUser(res.locals.user.userId);

    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return handleError(error, res);
  }
}
