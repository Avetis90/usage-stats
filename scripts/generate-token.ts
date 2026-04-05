/**
 * Generates a signed JWT for a given user ID.
 * Usage: npm run generate-token -- <userId>
 * Example: npm run generate-token -- 1
 */
import "dotenv/config";
import { SignJWT } from "jose";

async function main() {
  const userId = process.argv[2];

  if (!userId || isNaN(parseInt(userId, 10))) {
    console.error("Usage: npm run generate-token -- <userId>");
    process.exit(1);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not set in .env");
    process.exit(1);
  }

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(new TextEncoder().encode(secret));

  console.log(token);
}

main();
