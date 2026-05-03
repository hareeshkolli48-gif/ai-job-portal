import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

const USERS_STORAGE_KEY = "jobie-users-v1";
const SESSION_STORAGE_KEY = "jobie-session-v1";
const USERNAME_PATTERN = /^[a-z0-9._-]{3,24}$/;

const DEFAULT_USERS = [];
const LOCAL_EMAIL_DOMAIN = "jobie.local";

function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

function buildLocalEmail(username) {
  return `${username}@${LOCAL_EMAIL_DOMAIN}`;
}

function getStoredUsers() {
  const storedUsers = readStorage(USERS_STORAGE_KEY, DEFAULT_USERS);

  if (!Array.isArray(storedUsers)) {
    return DEFAULT_USERS;
  }

  return storedUsers
    .filter(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        typeof entry.username === "string" &&
        entry.username.trim()
    )
    .map((entry) => {
      const email = typeof entry.email === "string" ? entry.email.trim().toLowerCase() : "";
      const username = normalizeUsername(entry.username);

      return {
        ...entry,
        email: email || buildLocalEmail(username),
        username,
      };
    })
    .filter(
      (entry) =>
        entry.email &&
        entry.username &&
        entry.password
    );
}

function getStoredSession() {
  const storedSession = readStorage(SESSION_STORAGE_KEY, null);

  if (!storedSession || typeof storedSession !== "object") {
    return null;
  }

  const sessionUsername = normalizeUsername(storedSession.username);

  if (!sessionUsername) {
    return null;
  }

  return {
    ...storedSession,
    email:
      typeof storedSession.email === "string" && storedSession.email.trim()
        ? storedSession.email.trim().toLowerCase()
        : buildLocalEmail(sessionUsername),
    username: sessionUsername,
  };
}

function readStorage(key, fallbackValue) {
  try {
    const storedValue = window.localStorage.getItem(key);

    if (!storedValue) {
      return fallbackValue;
    }

    return JSON.parse(storedValue);
  } catch (error) {
    return fallbackValue;
  }
}

function buildSessionUser(user) {
  const { password, ...sessionUser } = user;
  return sessionUser;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(getStoredUsers);

  const [user, setUser] = useState(getStoredSession);

  useEffect(() => {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (user) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
      return;
    }

    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }, [user]);

  useEffect(() => {
    const syncAuthState = (event) => {
      if (event.key === USERS_STORAGE_KEY) {
        setUsers(getStoredUsers());
      }

      if (event.key === SESSION_STORAGE_KEY) {
        if (!event.newValue) {
          setUser(null);
          return;
        }

        setUser(getStoredSession());
      }
    };

    window.addEventListener("storage", syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
    };
  }, []);

  const signIn = ({ username, password }) => {
    const normalizedUsername = normalizeUsername(username);

    if (!normalizedUsername || !password) {
      throw new Error("Enter your username and password.");
    }

    const existingUser = users.find(
      (entry) => entry.username.toLowerCase() === normalizedUsername && entry.password === password
    );

    if (!existingUser) {
      throw new Error("We could not match that username and password.");
    }

    const sessionUser = buildSessionUser(existingUser);
    setUser(sessionUser);
    return sessionUser;
  };

  const signUp = ({ username, password }) => {
    const normalizedUsername = normalizeUsername(username);

    if (!normalizedUsername || !password) {
      throw new Error("Create a username and password to continue.");
    }

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      throw new Error("Use 3-24 letters, numbers, dots, underscores, or hyphens for username.");
    }

    const usernameAlreadyExists = users.some(
      (entry) => entry.username.toLowerCase() === normalizedUsername
    );

    if (usernameAlreadyExists) {
      throw new Error("That username is already taken. Choose another one.");
    }

    const newUser = {
      name: normalizedUsername,
      username: normalizedUsername,
      email: buildLocalEmail(normalizedUsername),
      password,
      title: "User",
      location: "Remote",
      company: "Jobie",
    };

    const nextUsers = [...users, newUser];

    setUsers(nextUsers);
    setUser(null);

    return buildSessionUser(newUser);
  };

  const signOut = () => {
    setUser(null);
  };

  const updateProfile = (updates) => {
    if (!user) {
      return null;
    }

    let nextSessionUser = null;

    setUsers((currentUsers) =>
      currentUsers.map((entry) => {
        if (entry.email.toLowerCase() !== user.email.toLowerCase()) {
          return entry;
        }

        const updatedUser = {
          ...entry,
          name: updates.name?.trim() || entry.name,
          title: updates.title?.trim() || entry.title,
          location: updates.location?.trim() || entry.location,
          company: updates.company?.trim() || entry.company,
        };

        nextSessionUser = buildSessionUser(updatedUser);
        return updatedUser;
      })
    );

    if (nextSessionUser) {
      setUser(nextSessionUser);
    }

    return nextSessionUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        signIn,
        signOut,
        signUp,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
