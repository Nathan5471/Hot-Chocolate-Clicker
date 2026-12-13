import jwt from "jsonwebtoken";

const generateToken = (userId: number): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET is not defined in the environment variables.");
    throw new Error("Failed to generate token");
  }

  return jwt.sign({ userId }, secret, { expiresIn: "90d" });
};

export default generateToken;
