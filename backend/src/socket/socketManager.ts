import { Server, Socket } from "socket.io";
import { parseCookie } from "cookie";
import {
  getGames,
  getGame,
  createGame,
  click,
  purchaseUpgrade,
  purchaseBooster,
  tickHotChocolatesPerSecond,
} from "../controllers/gameController";
import {
  updateUsername,
  updatePassword,
  getFriendRequests,
  getSentFriendRequests,
  getFriends,
  getBlockedUsers,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  blockUser,
  unblockUser,
  removeFriend,
} from "../controllers/authController";
import socketAuthenticate from "../utils/socketAuthenticate";

const gameSocket = (io: Server) => {
  let activePlayerCount: { [key: number]: number } = {};

  setInterval(async () => {
    const updatedGames = await tickHotChocolatesPerSecond();
    for (const updatedGame of updatedGames) {
      io.to(`game_${updatedGame.id}`).emit("gameUpdated", updatedGame);
    }
  }, 1000);

  io.use(async (socket: Socket, next) => {
    const cookies = parseCookie(socket.handshake.headers.cookie || "");
    const token = cookies.token;

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      const user = await socketAuthenticate(token);
      (socket as any).user = user;
      const cleanedUser = { id: user.id, username: user.username };
      socket.emit("userUpdated", cleanedUser);
      next();
    } catch (error) {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    let user = (socket as any).user;
    socket.join("waitingRoom");
    const games = await getGames(user.id);
    socket.emit("games", games);
    let chosenGame = null as null | number;

    socket.on("getGames", async () => {
      try {
        const games = await getGames(user.id);
        socket.emit("games", games);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to get games";
        socket.emit("error", { action: "getGames", errorMessage });
      }
    });

    socket.on(
      "joinGame",
      async ({ gameId, password }: { gameId: number; password?: string }) => {
        try {
          const game = await getGame(gameId, user.id, password);
          socket.leave("waitingRoom");
          socket.join(`game_${game.id}`);
          socket.emit("gameJoined", game);
          chosenGame = game.id;
          if (!Object.keys(activePlayerCount).includes(String(game.id))) {
            activePlayerCount[game.id] = 1;
          } else {
            activePlayerCount[game.id] += 1;
          }
          io.to(`game_${game.id}`).emit(
            "playerCount",
            activePlayerCount[game.id],
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Failed to join game";
          socket.emit("error", { action: "join", errorMessage });
        }
      },
    );

    socket.on(
      "createGame",
      async ({
        name,
        privacy,
        password,
      }: {
        name: string;
        privacy: "PUBLIC" | "PASSWORD_PROTECTED" | "FRIENDS_ONLY";
        password?: string;
      }) => {
        try {
          const game = await createGame(user.id, name, privacy, password);
          socket.leave("waitingRoom");
          socket.join(`game_${game.id}`);
          socket.emit("gameJoined", game);
          chosenGame = game.id;
          activePlayerCount[game.id] = 1;
          io.to(`game_${game.id}`).emit(
            "playerCount",
            activePlayerCount[game.id],
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Failed to create game";
          socket.emit("error", { action: "create", errorMessage });
        }
      },
    );

    socket.on("updateUsername", async (newUsername: string) => {
      try {
        const updatedUser = await updateUsername(user.id, newUsername);
        (socket as any).user = updatedUser;
        user = updatedUser;
        const cleanedUser = { id: user.id, username: user.username };
        socket.emit("userUpdated", cleanedUser);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to update username";
        socket.emit("error", { action: "updateUsername", errorMessage });
      }
    });

    socket.on("updatePassword", async (newPassword: string) => {
      try {
        const updatedUser = await updatePassword(user.id, newPassword);
        (socket as any).user = updatedUser;
        user = updatedUser;
        const cleanedUser = { id: user.id, username: user.username };
        socket.emit("userUpdated", cleanedUser);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to update password";
        socket.emit("error", { action: "updatePassword", errorMessage });
      }
    });

    socket.on("getFriendRequests", async () => {
      try {
        const friendRequests = await getFriendRequests(user.id);
        socket.emit("friendRequests", friendRequests);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to get friend requests";
        socket.emit("error", { action: "getFriendRequests", errorMessage });
      }
    });

    socket.on("getSentFriendRequests", async () => {
      try {
        const sentFriendRequests = await getSentFriendRequests(user.id);
        socket.emit("sentFriendRequests", sentFriendRequests);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to get sent friend requests";
        socket.emit("error", { action: "getSentFriendRequests", errorMessage });
      }
    });

    socket.on("getFriends", async () => {
      try {
        const friends = await getFriends(user.id);
        socket.emit("friends", friends);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to get friends";
        socket.emit("error", { action: "getFriends", errorMessage });
      }
    });

    socket.on("getBlockedUsers", async () => {
      try {
        const blockedUsers = await getBlockedUsers(user.id);
        socket.emit("blockedUsers", blockedUsers);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to get blocked users";
        socket.emit("error", { action: "getBlockedUsers", errorMessage });
      }
    });

    socket.on("sendFriendRequest", async (receiverUsername: string) => {
      try {
        const sentFriendRequests = await sendFriendRequest(
          user.id,
          receiverUsername,
        );
        socket.emit("sentFriendRequest", sentFriendRequests);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to send friend request";
        socket.emit("error", { action: "sendFriendRequest", errorMessage });
      }
    });

    socket.on("acceptFriendRequest", async (friendRequestId: number) => {
      try {
        const updatedFriendData = await acceptFriendRequest(
          friendRequestId,
          user.id,
        );
        socket.emit("friendRequests", updatedFriendData[0]);
        socket.emit("friends", updatedFriendData[1]);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to accept friend request";
        socket.emit("error", { action: "acceptFriendRequest", errorMessage });
      }
    });

    socket.on("rejectFriendRequest", async (friendRequestId: number) => {
      try {
        const updatedFriendRequest = await rejectFriendRequest(
          friendRequestId,
          user.id,
        );
        socket.emit("friendRequests", updatedFriendRequest);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to reject friend request";
        socket.emit("error", { action: "rejectFriendRequest", errorMessage });
      }
    });

    socket.on("cancelFriendRequest", async (friendRequestId: number) => {
      try {
        const updatedSentFriendRequests = await cancelFriendRequest(
          friendRequestId,
          user.id,
        );
        socket.emit("sentFriendRequests", updatedSentFriendRequests);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to cancel friend request";
        socket.emit("error", { action: "cancelFriendRequest", errorMessage });
      }
    });

    socket.on("blockUser", async (blockedUsername: string) => {
      try {
        const updatedFriendData = await blockUser(user.id, blockedUsername);
        socket.emit("blockedUsers", updatedFriendData[0]);
        socket.emit("friends", updatedFriendData[1]);
        socket.emit("friendRequests", updatedFriendData[2]);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to block user";
        socket.emit("error", { action: "blockUser", errorMessage });
      }
    });

    socket.on("unblockUser", async (blockId: number) => {
      try {
        const updatedBlockedUsers = await unblockUser(blockId, user.id);
        socket.emit("blockedUsers", updatedBlockedUsers);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to unblock user";
        socket.emit("error", { action: "unblockUser", errorMessage });
      }
    });

    socket.on("removeFriend", async (friendId: number) => {
      try {
        const updatedFriends = await removeFriend(friendId, user.id);
        socket.emit("friends", updatedFriends);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to remove friend";
        socket.emit("error", { action: "removeFriend", errorMessage });
      }
    });

    socket.on("click", async (gameId: number) => {
      try {
        const updatedGame = await click(gameId);
        io.to(`game_${gameId}`).emit("gameUpdated", updatedGame);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to click";
        socket.emit("error", { action: "click", errorMessage });
      }
    });

    socket.on("purchaseUpgrade", async (gameId: number, upgrade: number) => {
      try {
        const updatedGame = await purchaseUpgrade(gameId, upgrade);
        io.to(`game_${gameId}`).emit("gameUpdated", updatedGame);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to purchase upgrade";
        socket.emit("error", { action: "purchase", errorMessage });
      }
    });

    socket.on("purchaseBooster", async (gameId: number, booster: number) => {
      try {
        const updatedGame = await purchaseBooster(gameId, booster);
        io.to(`game_${gameId}`).emit("gameUpdated", updatedGame);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to purchase booster";
        socket.emit("error", { action: "purchaseBooster", errorMessage });
      }
    });

    socket.on("leaveGame", () => {
      if (chosenGame) {
        socket.leave(`game_${chosenGame}`);
        socket.join("waitingRoom");
        chosenGame = null;
      }
    });

    socket.on("disconnect", () => {
      if (chosenGame) {
        activePlayerCount[chosenGame] -= 1;
        io.to(`game_${chosenGame}`).emit(
          "playerCount",
          activePlayerCount[chosenGame],
        );
      }
    });
  });
};

export default gameSocket;
