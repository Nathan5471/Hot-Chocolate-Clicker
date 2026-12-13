import prisma from "../prisma/client";
import bcrypt from "bcrypt";
import generateToken from "../utils/generateToken";

export const signup = async (req: any, res: any) => {
  const { username, password } = req.body as {
    username: string;
    password: string;
  };

  try {
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUser) {
      return res.status(400).json({ error: "Username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    });

    return res.status(201).json({ message: "User created successfully" });
  } catch (error) {
    console.error("Error during signup:", error);
    return res.status(500).json({ error: "Failed to signup" });
  }
};

export const login = async (req: any, res: any) => {
  const { username, password } = req.body as {
    username: string;
    password: string;
  };

  try {
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return res
        .status(400)
        .json({ error: "Username or password is incorrect" });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res
        .status(400)
        .json({ error: "Username or password is incorrect" });
    }

    const token = generateToken(user.id);
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "strict",
      maxAge: 90 * 24 * 60 * 60 * 1000, // 90 days
    });
    return res.status(200).json({ message: "Login successful" });
  } catch (error) {
    console.error("Error during login:", error);
    return res.status(500).json({ error: "Failed to login" });
  }
};

export const updateUsername = async (userId: number, newUsername: string) => {
  try {
    const existingUser = await prisma.user.findUnique({
      where: { username: newUsername },
    });
    if (existingUser) {
      throw new Error("Username already exists");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new Error("User not found");
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { username: newUsername },
    });
    return updatedUser;
  } catch (error) {
    console.error("Error during username update:", error);
    throw new Error("Failed to update username");
  }
};

export const updatePassword = async (userId: number, newPassword: string) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new Error("User not found");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
    return updatedUser;
  } catch (error) {
    console.error("Error during password update:", error);
    throw new Error("Failed to update password");
  }
};

export const sendFriendRequest = async (
  senderId: number,
  receiverUsername: string,
) => {
  try {
    const sender = await prisma.user.findUnique({
      where: { id: senderId },
    });
    if (!sender) {
      throw new Error("Sender not found");
    }

    const receiver = await prisma.user.findUnique({
      where: { username: receiverUsername },
    });
    if (!receiver) {
      throw new Error("User not found");
    }

    const existingFriend = await prisma.friend.findFirst({
      where: {
        OR: [
          { user1Id: sender.id, user2Id: receiver.id },
          { user1Id: receiver.id, user2Id: sender.id },
        ],
      },
    });

    if (existingFriend && existingFriend.status === "ACCEPTED") {
      throw new Error("You are already friends");
    } else if (existingFriend && existingFriend.status === "PENDING") {
      throw new Error("Friend request already sent");
    } else if (existingFriend && existingFriend.status === "BLOCKED") {
      throw new Error("You cannot send a friend request to this user");
    }

    await prisma.friend.create({
      data: {
        user1Id: sender.id,
        user2Id: receiver.id,
      },
    });

    const friendRequests = await prisma.friend.findMany({
      where: {
        user2Id: receiver.id,
        status: "PENDING",
      },
    });
    return friendRequests;
  } catch (error) {
    console.error("Error during sending friend request:", error);
    throw new Error("Failed to send friend request");
  }
};
