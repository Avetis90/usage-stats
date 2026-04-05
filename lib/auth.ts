import { jwtVerify } from "jose";
import { type NextRequest } from "next/server";

export class AuthError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export async function verifyToken(
  request: NextRequest
): Promise<{ userId: number }> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    throw new AuthError(401, "Missing authorization token");
  }

  const secret = new TextEncoder().encode(process.env.JWT_SECRET);

  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = payload.sub ? parseInt(payload.sub, 10) : null;

    if (!userId || isNaN(userId)) {
      throw new AuthError(401, "Invalid token payload");
    }

    return { userId };
  } catch (e) {
    if (e instanceof AuthError) throw e;
    throw new AuthError(401, "Invalid or expired token");
  }
}
