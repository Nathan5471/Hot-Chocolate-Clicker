import prisma from "../prisma/client";
import jwt from "jsonwebtoken";

const socketAuthenticate = async (token: string) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET is not defined in the environment variables.");
    throw new Error("Unauthorized");
  }

  try {
    const decoded = jwt.verify(token, secret) as { userId: number };
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });
    if (!user) {
      throw new Error("Unauthorized");
    }
    return user;
  } catch (error) {
    throw new Error("Unauthorized");
  }
};

export default socketAuthenticate;
