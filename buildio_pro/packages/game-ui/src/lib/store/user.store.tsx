"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useQuery } from "convex/react";
import React from "react";

import { useRoomConfig } from "../room-config";

export type User = ReturnType<typeof useQuery<typeof api.user.getUserByToken>>;

const userStore = React.createContext<{
  userToken: string;
  handleSetUserToken?: (token: string) => void;
  user: User;
}>({
  userToken: "",
  user: undefined,
});

export const UserStoreProvider = ({
  children,
  authenticatedToken,
}: {
  children: React.ReactNode;
  /** An app-owned authenticated session takes priority over the guest token. */
  authenticatedToken?: string;
}) => {
  const { app } = useRoomConfig();
  const [guestToken, setUserToken] = React.useState("");
  const userToken = authenticatedToken ?? guestToken;

  const user = useQuery(
    api.user.getUserByToken,
    userToken ? { app, token: userToken } : "skip",
  );

  React.useEffect(() => {
    if (
      user?.success === false &&
      authenticatedToken === undefined &&
      localStorage.getItem("userToken") === userToken
    ) {
      localStorage.removeItem("userToken");
      setUserToken("");
    }
  }, [user, userToken, authenticatedToken]);

  const handleSetUserToken = React.useCallback(
    (token: string) => {
      localStorage.setItem("userToken", token);
      setUserToken(token);
    },
    [setUserToken],
  );

  React.useEffect(() => {
    const token = localStorage.getItem("userToken") ?? "";
    if (token) {
      setUserToken(token);
    }
  }, []);

  const valueObj = React.useMemo(() => {
    return {
      userToken,
      handleSetUserToken,
      user,
    };
  }, [userToken, handleSetUserToken, user]);

  return <userStore.Provider value={valueObj}>{children}</userStore.Provider>;
};

export const useUserStore = () => {
  const context = React.useContext(userStore);

  if (!context) {
    throw new Error("User store should be within the provider");
  }

  return context;
};
