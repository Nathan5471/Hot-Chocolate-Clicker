import { useState, useEffect } from "react";
import socket from "./socket";
import formatNumber from "./utils/formatNumber";
import { toast } from "react-toastify";

interface Error {
  action: string;
  errorMessage: string;
}

interface Game {
  id: number;
  name: string;
  owner?: {
    id: number;
    username: string;
  };
  gamePrivacy: "PUBLIC" | "PASSWORD_PROTECTED" | "FRIENDS_ONLY";
  hotChocolates: number;
  allTimeHotChocolates: number;
  hotChocolatesPerClick: number;
  hotChocolatesPerClickMultiplier: number;
  hotChocolatesPerSecond: number;
  purchasedBoosters: number[];
  upgrade1: number;
  upgrade2: number;
  upgrade3: number;
  upgrade4: number;
  upgrade5: number;
  upgrade6: number;
  upgrade7: number;
  upgrade8: number;
  upgrade9: number;
  upgrade10: number;
  upgrade11: number;
}

interface GameListGame {
  id: number;
  name: string;
  gameOwner?: string;
  gamePrivacy: "PUBLIC" | "PASSWORD_PROTECTED" | "FRIENDS_ONLY";
}

interface GameList {
  publicGames: GameListGame[];
  passwordProtectedGames: GameListGame[];
  friendsOnlyGames: GameListGame[];
  myGames: GameListGame[];
}

interface User {
  id: number;
  username: string;
}

interface FriendRequest {
  id: number;
  user1: {
    id: number;
    username: string;
  };
  user1Id: number;
  user2: {
    id: number;
    username: string;
  };
  user2Id: number;
  status: "PENDING" | "ACCEPTED" | "BLOCKED";
}

function App() {
  const [currentPage, setCurrentPage] = useState<
    "gameList" | "createGame" | "inGame" | "accountSettings" | "manageFriends"
  >("gameList");
  const [error, setError] = useState<Error | null>(null);
  const [gameList, setGameList] = useState<GameList>({
    publicGames: [],
    passwordProtectedGames: [],
    friendsOnlyGames: [],
    myGames: [],
  });
  const [password, setPassword] = useState("");
  const [game, setGame] = useState<Game | null>(null);
  const [playerCount, setPlayerCount] = useState<number>(0);
  const boosterMap = {
    1: { price: 5000, effect: 2 },
    2: { price: 150000, effect: 2 },
    3: { price: 75000000, effect: 3 },
    4: { price: 3000000000, effect: 2 },
    5: { price: 600000000000, effect: 4 },
  };
  const [user, setUser] = useState<User | null>(null);
  const [newUsername, setNewUsername] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [sentFriendRequests, setSentFriendRequests] = useState<FriendRequest[]>(
    [],
  );
  const [friends, setFriends] = useState<FriendRequest[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<FriendRequest[]>([]);
  const [sendFriendRequestUsername, setSendFriendRequestUsername] =
    useState("");
  const [blockUserUsername, setBlockUserUsername] = useState("");
  const [newGameName, setNewGameName] = useState("");
  const [newGamePrivacy, setNewGamePrivacy] = useState<
    "PUBLIC" | "PASSWORD_PROTECTED" | "FRIENDS_ONLY"
  >("PUBLIC");
  const [newGamePassword, setNewGamePassword] = useState("");
  const [showGamePassword, setShowGamePassword] = useState(false);

  useEffect(() => {
    socket.on("games", (games: GameList) => {
      setGameList(games);
    });

    socket.on("updatedUser", (updatedUser: User) => {
      setUser(updatedUser);
      toast.success("User updated successfully");
    });

    socket.on("friendRequests", (requests: FriendRequest[]) => {
      setFriendRequests(requests);
    });

    socket.on("sentFriendRequests", (requests: FriendRequest[]) => {
      setSentFriendRequests(requests);
    });

    socket.on("friends", (friends: FriendRequest[]) => {
      setFriends(friends);
    });

    socket.on("blockedUsers", (blockedUsers: FriendRequest[]) => {
      setBlockedUsers(blockedUsers);
    });

    socket.on("gameJoined", (game: Game) => {
      setGame(game);
      setCurrentPage("inGame");
    });

    socket.on("gameUpdated", (game: Game) => {
      setGame(game);
    });

    socket.on("playerCount", (newPlayerCount: number) => {
      setPlayerCount(newPlayerCount);
    });

    socket.on("error", (data: { action: string; errorMessage: string }) => {
      console.error(`Error during ${data.action}:`, data.errorMessage);
      setError(data);
      if (
        data.action !== "updateUsername" &&
        data.action !== "updatePassword" &&
        data.action !== "createGame"
      ) {
        toast.error(`Error during ${data.action}`);
      }
    });

    socket.on("connect_error", (connectionError: any) => {
      console.error("Connection error:", connectionError);
      if (connectionError.message === "Unauthorized") {
        window.location.href = "/login";
      }
    });
  }, []);

  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (currentPage === "gameList") {
        socket.emit("getGames");
      }
    }, 5000);

    return () => clearInterval(refreshInterval);
  }, [currentPage]);

  const updateUsername = () => {
    if (!newUsername) return;
    if (error && error.action === "updateUsername") {
      setError(null);
    }
    socket.emit("updateUsername", newUsername);
  };

  const updatePassword = () => {
    if (!newPassword) return;
    if (error && error.action === "updatePassword") {
      setError(null);
    }
    socket.emit("updatePassword", newPassword);
  };

  const getFriendRequests = () => {
    socket.emit("getFriendRequests");
  };

  const getSentFriendRequests = () => {
    socket.emit("getSentFriendRequests");
  };

  const getFriends = () => {
    socket.emit("getFriends");
  };

  const getBlockedUsers = () => {
    socket.emit("getBlockedUsers");
  };

  const sendFriendRequest = () => {
    if (!sendFriendRequestUsername) return;
    socket.emit("sendFriendRequest", sendFriendRequestUsername);
  };

  const acceptFriendRequest = (requestId: number) => {
    socket.emit("acceptFriendRequest", requestId);
  };

  const rejectFriendRequest = (requestId: number) => {
    socket.emit("rejectFriendRequest", requestId);
  };

  const cancelFriendRequest = (requestId: number) => {
    socket.emit("cancelFriendRequest", requestId);
  };

  const blockUser = (username?: string) => {
    if (!blockUserUsername && !username) return;
    socket.emit("blockUser", username || blockUserUsername);
  };

  const unblockUser = (blockId: number) => {
    socket.emit("unblockUser", blockId);
  };

  const removeFriend = (friendId: number) => {
    socket.emit("removeFriend", friendId);
  };

  const joinGame = (gameId: number, password?: string) => {
    socket.emit("joinGame", { gameId, password });
  };

  const createGame = () => {
    if (!newGameName) return;
    if (newGamePrivacy === "PASSWORD_PROTECTED" && !newGamePassword) return;
    socket.emit("createGame", {
      name: newGameName,
      privacy: newGamePrivacy,
      password: newGamePrivacy,
    });
  };

  const clickButton = () => {
    if (!game) return;
    socket.emit("click", game.id);
  };

  const purchaseUpgrade = (upgrade: number) => {
    if (!game) return;
    if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].includes(upgrade)) return;
    const upgradeAmountMap = {
      1: game.upgrade1,
      2: game.upgrade2,
      3: game.upgrade3,
      4: game.upgrade4,
      5: game.upgrade5,
      6: game.upgrade6,
      7: game.upgrade7,
      8: game.upgrade8,
      9: game.upgrade9,
      10: game.upgrade10,
      11: game.upgrade11,
    };
    const price = Math.round(
      5 ** upgrade *
        1.25 **
          upgradeAmountMap[
            upgrade as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
          ],
    );
    if (price > game.hotChocolates) return;
    socket.emit("purchaseUpgrade", game.id, upgrade);
  };

  const purchaseBooster = (booster: number) => {
    if (!game) return;
    if (!Object.keys(boosterMap).includes(String(booster))) return;
    const price = boosterMap[booster as 1 | 2 | 3 | 4 | 5].price;
    if (price > game.hotChocolates) return;
    socket.emit("purchaseBooster", game.id, booster);
  };

  const leaveGame = () => {
    socket.emit("leaveGame");
    setGame(null);
    setCurrentPage("gameList");
    socket.emit("getGames");
  };

  if (currentPage === "gameList") {
    return (
      <div className="w-screen h-screen flex flex-row gap-4 bg-primary-a0 p-8 items-center justify-center">
        <div className="flex flex-col w-full h-10/12 bg-primary-a1 p-4 rounded-lg">
          <h2 className="text-xl font-bold text-center">Public Games</h2>
          {gameList.publicGames.length === 0 ? (
            <p className="text-center mt-2">No public games available.</p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {gameList.publicGames.map((game) => (
                <div
                  key={game.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">
                    {game.name} ({game.gameOwner || "Unknown"})
                  </p>
                  <button
                    className="ml-auto p-2 rounded-lg bg-primary-a3 hover:bg-primary-a4 font-bold"
                    onClick={() => joinGame(game.id)}
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col w-full h-10/12 bg-primary-a1 p-4 rounded-lg">
          <h2 className="text-xl font-bold text-center">
            Password Protected Games
          </h2>
          {gameList.passwordProtectedGames.length === 0 ? (
            <p className="text-center mt-2">
              No password protected games available.
            </p>
          ) : (
            <div className="flex flex-col gap-2 mt-1">
              <div className="flex flex-row gap-2">
                <label htmlFor="gamePassword" className="text-lg font-bold">
                  Game Password
                </label>
                <input
                  type="password"
                  id="gamePassword"
                  name="gamePassword"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="ml-auto p-2 rounded-lg w-full bg-primary-a2"
                />
              </div>
              <div className="flex flex-col gap-2 overflow-y-auto h-full">
                {gameList.passwordProtectedGames.map((game) => (
                  <div
                    key={game.id}
                    className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                  >
                    <p className="text-lg">
                      {game.name} ({game.gameOwner || "Unknown"})
                    </p>
                    <button
                      className="ml-auto p-2 rounded-lg bg-primary-a3 hover:bg-primary-a4 font-bold"
                      onClick={() => {
                        if (!password) {
                          toast.error(
                            "Please enter a password to join this game",
                          );
                          return;
                        }
                        joinGame(game.id, password);
                      }}
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col w-full h-10/12 bg-primary-a1 p-4 rounded-lg">
          <h2 className="text-xl font-bold text-center">Friend's Games</h2>
          {gameList.friendsOnlyGames.length === 0 ? (
            <p className="text-center mt-2">No friend's games available.</p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {gameList.friendsOnlyGames.map((game) => (
                <div
                  key={game.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">
                    {game.name} ({game.gameOwner || "Unknown"})
                  </p>
                  <button
                    className="ml-auto p-2 rounded-lg bg-primary-a3 hover:bg-primary-a4 font-bold"
                    onClick={() => joinGame(game.id)}
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col w-full h-10/12 bg-primary-a1 p-4 rounded-lg">
          <h2 className="text-xl font-bold text-center">Your Games</h2>
          {gameList.myGames.length === 0 ? (
            <p className="text-center mt-2">You haven't started any games.</p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              <button
                className="mb-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
                onClick={() => setCurrentPage("createGame")}
              >
                Create Game
              </button>
              {gameList.myGames.map((game) => (
                <div
                  key={game.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">{game.name}</p>
                  <button
                    className="ml-auto p-2 rounded-lg bg-primary-a3 hover:bg-primary-a4 font-bold"
                    onClick={() => joinGame(game.id)}
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <button
          className="absolute top-2 right-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3"
          onClick={() => setCurrentPage("accountSettings")}
        >
          Account Settings
        </button>
      </div>
    );
  }

  if (currentPage === "accountSettings") {
    return (
      <div className="w-screen h-screen flex bg-primary-a0 items-center justify-center">
        <div className="w-1/3 h-2/3 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h1 className="text-3xl text-center font-bold">Account Settings</h1>
          <label
            htmlFor="username"
            className="text-xl font-bold text-left mt-4"
          >
            New Username
          </label>
          <input
            type="text"
            id="username"
            name="username"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            className="mt-1 p-2 rounded-lg w-full bg-primary-a2"
          />
          {error && error.action === "updateUsername" && (
            <p className="text-red-500 text-lg mt-2">{error.errorMessage}</p>
          )}
          <button
            className="mt-2 p-2 rounded-lg w-full bg-primary-a2 hover:bg-primary-a3 font-bold"
            onClick={updateUsername}
          >
            Update Username
          </button>
          <label
            htmlFor="password"
            className="text-xl font-bold text-left mt-4"
          >
            New Password
          </label>
          <div className="flex flex-row gap-2 mt-1">
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="p-2 rounded-lg w-full bg-primary-a2"
            />
            <button
              className="p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {error && error.action === "updatePassword" && (
            <p className="text-red-500 text-lg mt-2">{error.errorMessage}</p>
          )}
          <button
            className="mt-2 p-2 rounded-lg w-full bg-primary-a2 hover:bg-primary-a3 font-bold"
            onClick={updatePassword}
          >
            Update Password
          </button>
          <label className="text-xl font-bold text-left mt-4">Friends</label>
          <button
            className="mt-2 p-2 rounded-lg w-full bg-primary-a2 hover:bg-primary-a3 font-bold"
            onClick={() => {
              getFriendRequests();
              getSentFriendRequests();
              getFriends();
              getBlockedUsers();
              setCurrentPage("manageFriends");
            }}
          >
            Manage Friends
          </button>
        </div>
        <button
          className="absolute top-2 right-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3"
          onClick={() => setCurrentPage("gameList")}
        >
          Back
        </button>
      </div>
    );
  }

  if (currentPage === "manageFriends") {
    return (
      <div className="w-screen h-screen flex flex-row bg-primary-a0 items-center justify-center gap-4 p-4">
        <div className="w-full h-1/2 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h2 className="text-xl font-bold text-center">Friends</h2>
          {friends.length === 0 ? (
            <p className="text-center mt-2">You don't have any friends yet</p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {friends.map((friend) => (
                <div
                  key={friend.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">
                    {friend.user1Id === user?.id
                      ? friend.user2.username
                      : friend.user1.username}
                  </p>
                  <button
                    className="ml-auto p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() =>
                      removeFriend(
                        friend.user1Id === user?.id
                          ? friend.user2Id
                          : friend.user1Id,
                      )
                    }
                  >
                    Remove
                  </button>
                  <button
                    className="ml-2 p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() => {
                      blockUser(
                        friend.user1Id === user?.id
                          ? friend.user2.username
                          : friend.user1.username,
                      );
                    }}
                  >
                    Block
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="w-full h-1/2 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h2 className="text-xl font-bold text-center">Friend Requests</h2>
          <div className="flex flex-row gap-2 mt-1">
            <input
              type="text"
              id="username"
              name="username"
              value={sendFriendRequestUsername}
              onChange={(e) => setSendFriendRequestUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendFriendRequest();
                }
              }}
              placeholder="Username"
              className="p-2 rounded-lg w-full bg-primary-a2"
            />
            <button
              className="p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
              onClick={sendFriendRequest}
            >
              Send
            </button>
          </div>
          {friendRequests.length === 0 ? (
            <p className="text-center mt-2">
              You don't have any friend requests yet
            </p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {friendRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">{request.user1.username}</p>
                  <button
                    className="ml-auto p-2 rounded-lg font-bold font-white bg-green-500 hover:bg-green-600"
                    onClick={() => acceptFriendRequest(request.id)}
                  >
                    Accept
                  </button>
                  <button
                    className="ml-2 p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() => rejectFriendRequest(request.id)}
                  >
                    Decline
                  </button>
                  <button
                    className="ml-2 p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() => blockUser(request.user1.username)}
                  >
                    Block
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="w-full h-1/2 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h2 className="text-xl font-bold text-center">
            Sent Friend Requests
          </h2>
          {sentFriendRequests.length === 0 ? (
            <p className="text-center mt-2">
              You haven't sent any friend requests yet
            </p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {sentFriendRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">{request.user2.username}</p>
                  <button
                    className="ml-auto p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() => cancelFriendRequest(request.id)}
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="w-full h-1/2 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h2 className="text-xl font-bold text-center">Blocked Users</h2>
          <div className="flex flex-row gap-2 mt-1">
            <input
              type="text"
              id="username"
              name="username"
              value={blockUserUsername}
              onChange={(e) => setBlockUserUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  blockUser();
                }
              }}
              placeholder="Username"
              className="p-2 rounded-lg w-full bg-primary-a2"
            />
            <button
              className="p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
              onClick={() => blockUser()}
            >
              Block
            </button>
          </div>
          {blockedUsers.length === 0 ? (
            <p className="text-center mt-2">
              You haven't blocked any users yet
            </p>
          ) : (
            <div className="flex flex-col gap-2 mt-1 overflow-y-auto h-full">
              {blockedUsers.map((blockedUser) => (
                <div
                  key={blockedUser.id}
                  className="flex flex-row items-center bg-primary-a2 p-2 rounded-lg"
                >
                  <p className="text-lg">{blockedUser.user2.username}</p>
                  <button
                    className="ml-auto p-2 rounded-lg font-bold font-white bg-red-500 hover:bg-red-600"
                    onClick={() => unblockUser(blockedUser.id)}
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <button
          className="absolute top-2 right-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3"
          onClick={() => setCurrentPage("accountSettings")}
        >
          Back
        </button>
      </div>
    );
  }

  if (currentPage === "createGame") {
    return (
      <div className="w-screen h-screen flex bg-primary-a0 items-center justify-center">
        <div className="w-1/2 flex flex-col bg-primary-a1 rounded-lg p-4">
          <h1 className="text-3xl text-center font-bold">Create Game</h1>
          <div className="flex flex-row gap-2 mt-4 items-center">
            <label htmlFor="gameName" className="text-xl font-bold w-1/4">
              Game Name
            </label>
            <input
              type="text"
              id="gameName"
              name="gameName"
              value={newGameName}
              onChange={(e) => setNewGameName(e.target.value)}
              placeholder="Enter game name"
              className="p-2 rounded-lg w-full bg-primary-a2"
            />
          </div>
          <label htmlFor="gamePrivacy" className="text-xl font-bold mt-4">
            Game Privacy
          </label>
          <div className="flex flex-row gap-2 mt-1">
            <div
              className={`flex items-center justify-center w-full p-2 rounded-lg font-bold ${newGamePrivacy === "PUBLIC" ? "bg-primary-a3 border-5 border-primary-a4 hover:bg-primary-a4" : "bg-primary-a2 hover:bg-primary-a3"}`}
              onClick={() => setNewGamePrivacy("PUBLIC")}
            >
              Public
            </div>
            <div
              className={`flex items-center justify-center w-full p-2 rounded-lg font-bold ${newGamePrivacy === "PASSWORD_PROTECTED" ? "bg-primary-a3 border-5 border-primary-a4 hover:bg-primary-a4" : "bg-primary-a2 hover:bg-primary-a3"}`}
              onClick={() => setNewGamePrivacy("PASSWORD_PROTECTED")}
            >
              Password Protected
            </div>
            <div
              className={`flex items-center justify-center w-full p-2 rounded-lg font-bold ${newGamePrivacy === "FRIENDS_ONLY" ? "bg-primary-a3 border-5 border-primary-a4 hover:bg-primary-a4" : "bg-primary-a2 hover:bg-primary-a3"}`}
              onClick={() => setNewGamePrivacy("FRIENDS_ONLY")}
            >
              Friends Only
            </div>
          </div>
          {newGamePrivacy === "PASSWORD_PROTECTED" && (
            <div className="flex flex-row gap-2 mt-4 items-center">
              <label htmlFor="gamePassword" className="text-xl font-bold w-1/3">
                Game Password
              </label>
              <input
                type={showGamePassword ? "text" : "password"}
                id="gamePassword"
                name="gamePassword"
                value={newGamePassword}
                onChange={(e) => setNewGamePassword(e.target.value)}
                placeholder="Enter game password"
                className="p-2 rounded-lg w-full bg-primary-a2"
              />
              <button
                className="p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
                onClick={() => setShowGamePassword(!showGamePassword)}
              >
                {showGamePassword ? "Hide" : "Show"}
              </button>
            </div>
          )}
          {error && error.action === "createGame" && (
            <p className="text-red-500 text-lg mt-2">{error.errorMessage}</p>
          )}
          <div className="flex flex-row gap-2 mt-4">
            <button
              className="w-full p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
              onClick={createGame}
            >
              Create Game
            </button>
            <button
              className="w-full p-2 rounded-lg bg-red-500 hover:bg-red-600 font-bold"
              onClick={() => setCurrentPage("gameList")}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (currentPage === "inGame" && !game) {
    return (
      <div className="w-screen h-screen flex flex-row bg-primary-a0 items-center justify-center">
        <h1 className="text-3xl font-bold">Game not found</h1>
        <button
          className="absolute top-2 right-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3"
          onClick={() => setCurrentPage("accountSettings")}
        >
          Account Settings
        </button>
      </div>
    );
  }

  if (currentPage === "inGame" && game) {
    return (
      <div className="w-screen h-screen flex flex-row">
        <div className="w-2/3 flex flex-row items-center justify-center bg-primary-a0">
          <div className="w-2/5 aspect-square flex items-center justify-center bg-primary-a1 rounded-lg p-4">
            <button className="w-11/12 h-11/12 flex items-center justify-center hover:scale-110 transition-transform">
              <img
                src="/hotChocolate.png"
                alt="Hot Chocolate"
                draggable={false}
                className="w-11/12 h-11/12"
                onClick={clickButton}
              />
            </button>
          </div>
          <div className="h-8/12 ml-2 flex flex-col p-2 bg-primary-a1 rounded-lg">
            <h2 className="text-xl font-bold">Stats</h2>
            <div className="flex flex-col mt-2 gap-2">
              <div className="w-25 h-full flex flex-col items-center bg-primary-a2 rounded-lg p-2">
                <p className="text-2xl">
                  {formatNumber(
                    game.hotChocolatesPerClick *
                      game.hotChocolatesPerClickMultiplier,
                  )}
                </p>
                <p>Per Click</p>
              </div>
              <div className="w-25 h-full flex flex-col items-center bg-primary-a2 rounded-lg p-2">
                <p className="text-2xl">
                  {formatNumber(game.hotChocolatesPerSecond)}
                </p>
                <p>Per Second</p>
              </div>
              <div className="w-25 h-full flex flex-col items-center bg-primary-a2 rounded-lg p-2">
                <p className="text-2xl">
                  {formatNumber(
                    game.upgrade1 +
                      game.upgrade2 +
                      game.upgrade3 +
                      game.upgrade4 +
                      game.upgrade5 +
                      game.upgrade6 +
                      game.upgrade7 +
                      game.upgrade8 +
                      game.upgrade9 +
                      game.upgrade10 +
                      game.upgrade11,
                  )}
                </p>
                <p>Purchases</p>
              </div>
              <div className="w-25 h-full flex flex-col items-center bg-primary-a2 rounded-lg p-2">
                <p className="text-2xl">
                  {formatNumber(game.allTimeHotChocolates)}
                </p>
                <p>All Time</p>
              </div>
            </div>
          </div>
        </div>
        <div className="w-1/3 h-screen flex flex-col items-center bg-primary-a1 p-6">
          <h1 className="text-3xl font-bold text-center mb-2">
            {formatNumber(game.hotChocolates)} Hot Chocolates
          </h1>
          <div className="w-full h-full overflow-y-auto flex flex-col gap-2">
            {(() => {
              const remainingBoosters = Object.keys(boosterMap).filter(
                (booster) => {
                  return !game.purchasedBoosters.includes(Number(booster));
                },
              );
              const booster =
                boosterMap[Number(remainingBoosters[0]) as 1 | 2 | 3 | 4 | 5];
              return (
                <button
                  className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
                  onClick={() => purchaseBooster(Number(remainingBoosters[0]))}
                >
                  <div className="flex flex-row w-full">
                    <h2 className="text-lg text-left font-bold">
                      Booster #{remainingBoosters[0]}
                    </h2>
                    <p className="ml-auto">{formatNumber(booster.price)} HCs</p>
                  </div>
                  <p>
                    Multiplies hot chocolates per click by {booster.effect}x
                  </p>
                </button>
              );
            })()}
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(1)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  More Chocolate ({formatNumber(game.upgrade1)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 1 * 0.4) * 1.4 ** game.upgrade1,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Get 15 more hot chocolate per click</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(2)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Better Machine ({formatNumber(game.upgrade2)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 2 * 0.4) * 1.4 ** game.upgrade2,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make 80 hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(3)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Automated Machine ({formatNumber(game.upgrade3)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 3 * 0.4) * 1.4 ** game.upgrade3,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make 300 hot chocholates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(4)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Extra Machine ({formatNumber(game.upgrade4)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 4 * 0.4) * 1.4 ** game.upgrade4,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(1000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(5)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Employee ({formatNumber(game.upgrade5)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 5 * 0.4) * 1.4 ** game.upgrade5,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(20000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(6)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Shop ({formatNumber(game.upgrade6)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 6 * 0.4) * 1.4 ** game.upgrade6,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(130000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(7)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Super Machine ({formatNumber(game.upgrade7)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 7 * 0.4) * 1.4 ** game.upgrade7,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(750000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(8)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Super Store ({formatNumber(game.upgrade8)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 8 * 0.4) * 1.4 ** game.upgrade8,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(1000000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(9)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Factory ({formatNumber(game.upgrade9)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 9 * 0.4) * 1.4 ** game.upgrade9,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(15000000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(10)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Chocolate Training ({formatNumber(game.upgrade10)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 10 * 0.4) * 1.4 ** game.upgrade10,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(64000000)} hot chocolates per second</p>
            </button>
            <button
              className="w-full h-20 flex flex-col bg-primary-a2 hover:bg-primary-a3 transition-colors rounded-lg p-2"
              onClick={() => purchaseUpgrade(11)}
            >
              <div className="flex flex-row w-full">
                <h2 className="text-lg text-left font-bold">
                  Plantation ({formatNumber(game.upgrade11)})
                </h2>
                <p className="ml-auto">
                  {formatNumber(
                    Math.round(
                      105.36 ** (0.6 + 11 * 0.4) * 1.4 ** game.upgrade11,
                    ),
                  )}{" "}
                  HCs
                </p>
              </div>
              <p>Make {formatNumber(100000000)} hot chocolates per second</p>
            </button>
          </div>
        </div>
        <p className="absolute top-2 left-2 text-xl">
          {playerCount} Players Online
        </p>
        <button
          className="absolute bottom-2 left-2 p-2 rounded-lg bg-primary-a2 hover:bg-primary-a3 font-bold"
          onClick={leaveGame}
        >
          Leave Game
        </button>
      </div>
    );
  }
}

export default App;
