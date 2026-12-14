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

export const getFriendRequests = async (userId: number) => {
  try {
    const friendRequests = await prisma.friend.findMany({
      where: {
        user2Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return friendRequests;
  } catch (error) {
    console.error("Error during fetching friend requests:", error);
    throw new Error("Failed to fetch friend requests");
  }
};

export const getSentFriendRequests = async (userId: number) => {
  try {
    const sentFriendRequests = await prisma.friend.findMany({
      where: {
        user1Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return sentFriendRequests;
  } catch (error) {
    console.error("Error during fetching friend requests:", error);
    throw new Error("Failed to fetch friend requests");
  }
};

export const getFriends = async (userId: number) => {
  try {
    const friends = await prisma.friend.findMany({
      where: {
        OR: [
          { user1Id: userId, status: "ACCEPTED" },
          { user2Id: userId, status: "ACCEPTED" },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return friends;
  } catch (error) {
    console.error("Error during fetching friend requests:", error);
    throw new Error("Failed to fetch friend requests");
  }
};

export const getBlockedUsers = async (userId: number) => {
  try {
    const blockedUsers = await prisma.friend.findMany({
      where: {
        user1Id: userId,
        status: "BLOCKED",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return blockedUsers;
  } catch (error) {
    console.error("Error during fetching friend requests:", error);
    throw new Error("Failed to fetch friend requests");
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

    const sentFriendRequests = await prisma.friend.findMany({
      where: {
        user1Id: sender.id,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return sentFriendRequests;
  } catch (error) {
    console.error("Error during sending friend request:", error);
    throw new Error("Failed to send friend request");
  }
};

export const acceptFriendRequest = async (
  friendRequestId: number,
  userId: number,
) => {
  try {
    const friendRequest = await prisma.friend.findUnique({
      where: { id: friendRequestId },
    });
    if (!friendRequest) {
      throw new Error("Friend request not found");
    }

    if (friendRequest.user2Id !== userId) {
      throw new Error("You are not authorized to accept this friend request");
    }
    if (friendRequest.status !== "PENDING") {
      throw new Error("Friend request is not pending");
    }

    await prisma.friend.update({
      where: { id: friendRequestId },
      data: { status: "ACCEPTED" },
    });

    const updatedFriendRequests = await prisma.friend.findMany({
      where: {
        user2Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    const updatedFriends = await prisma.friend.findMany({
      where: {
        OR: [
          { user1Id: userId, status: "ACCEPTED" },
          { user2Id: userId, status: "ACCEPTED" },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return [updatedFriendRequests, updatedFriends];
  } catch (error) {
    console.error("Error during accepting friend request:", error);
    throw new Error("Failed to accept friend request");
  }
};

export const rejectFriendRequest = async (
  friendRequestId: number,
  userId: number,
) => {
  try {
    const friendRequest = await prisma.friend.findUnique({
      where: { id: friendRequestId },
    });
    if (!friendRequest) {
      throw new Error("Friend request not found");
    }
    if (friendRequest.user2Id !== userId) {
      throw new Error("You are not authorized to reject this friend request");
    }
    if (friendRequest.status !== "PENDING") {
      throw new Error("Friend request is not pending");
    }
    await prisma.friend.delete({
      where: { id: friendRequestId },
    });

    const updatedFriendRequests = await prisma.friend.findMany({
      where: {
        user2Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return updatedFriendRequests;
  } catch (error) {
    console.error("Error during rejecting friend request:", error);
    throw new Error("Failed to reject friend request");
  }
};

export const cancelFriendRequest = async (
  friendRequestId: number,
  userId: number,
) => {
  try {
    const friendRequest = await prisma.friend.findUnique({
      where: { id: friendRequestId },
    });
    if (!friendRequest) {
      throw new Error("Friend request not found");
    }
    if (friendRequest.user1Id !== userId) {
      throw new Error("You are not authorized to cancel this friend request");
    }
    if (friendRequest.status !== "PENDING") {
      throw new Error("Friend request is not pending");
    }

    await prisma.friend.delete({
      where: { id: friendRequestId },
    });

    const updatedSentFriendRequests = await prisma.friend.findMany({
      where: {
        user1Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return updatedSentFriendRequests;
  } catch (error) {
    console.error("Error during canceling friend request:", error);
    throw new Error("Failed to cancel friend request");
  }
};

export const blockUser = async (userId: number, blockedUsername: string) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new Error("User not found");
    }

    const blockedUser = await prisma.user.findUnique({
      where: { username: blockedUsername },
    });
    if (!blockedUser) {
      throw new Error("Blocked user not found");
    }

    const existingFriendRequest = await prisma.friend.findFirst({
      where: {
        OR: [
          { user1Id: userId, user2Id: blockedUser.id },
          { user1Id: blockedUser.id, user2Id: userId },
        ],
      },
    });

    if (existingFriendRequest) {
      if (existingFriendRequest.status === "BLOCKED") {
        throw new Error("There is already a blocking");
      }
      await prisma.friend.delete({ where: { id: existingFriendRequest.id } });
    }

    await prisma.friend.create({
      data: {
        user1Id: userId,
        user2Id: blockedUser.id,
        status: "BLOCKED",
      },
    });

    const updatedBlockedUsers = await prisma.friend.findMany({
      where: {
        user1Id: userId,
        status: "BLOCKED",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    const updatedFriends = await prisma.friend.findMany({
      where: {
        OR: [
          { user1Id: userId, status: "ACCEPTED" },
          { user2Id: userId, status: "ACCEPTED" },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    const updatedFriendRequests = await prisma.friend.findMany({
      where: {
        user2Id: userId,
        status: "PENDING",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return [updatedBlockedUsers, updatedFriends, updatedFriendRequests];
  } catch (error) {
    console.error("Error during blocking user:", error);
    throw new Error("Failed to block user");
  }
};

export const unblockUser = async (userId: number, blockId: number) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new Error("User not found");
    }

    const blockedUser = await prisma.friend.findUnique({
      where: { id: blockId },
    });
    if (!blockedUser) {
      throw new Error("Blocked user not found");
    }
    if (blockedUser.user1Id !== userId) {
      throw new Error("You are not authorized to unblock this user");
    }
    if (blockedUser.status !== "BLOCKED") {
      throw new Error("This user is not blocked");
    }

    await prisma.friend.delete({
      where: { id: blockId },
    });

    const updatedBlockedUsers = await prisma.friend.findMany({
      where: {
        user1Id: userId,
        status: "BLOCKED",
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return updatedBlockedUsers;
  } catch (error) {
    console.error("Error during unblocking user:", error);
    throw new Error("Failed to unblock user");
  }
};

export const removeFriend = async (friendId: number, userId: number) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error("User not found");
    }

    const friend = await prisma.friend.findUnique({
      where: { id: friendId },
    });
    if (!friend) {
      throw new Error("You are not friends");
    }

    await prisma.friend.delete({
      where: { id: friendId },
    });

    const friends = await prisma.friend.findMany({
      where: {
        OR: [
          { user1Id: userId, status: "ACCEPTED" },
          { user2Id: userId, status: "ACCEPTED" },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            username: true,
          },
        },
        user2: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    return friends;
  } catch (error) {
    console.error("Error removing friend:", error);
    throw new Error("Failed to remove friend");
  }
};
