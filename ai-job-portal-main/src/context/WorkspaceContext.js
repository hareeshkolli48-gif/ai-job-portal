import { createContext, useContext, useEffect, useState } from "react";
import { applicationBoard } from "../data/portalData";
import { useAuth } from "./AuthContext";

const WorkspaceContext = createContext(null);

const STORAGE_PREFIX = "jobie-workspace-v1";
const ACTIVE_NOTIFICATION_LINKS = new Set(["/applications"]);
const APPLICATION_TIME_OFFSETS = [
  2 * 24 * 60 * 60 * 1000,
  4 * 24 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
  6 * 24 * 60 * 60 * 1000,
];
const NOTIFICATION_TIME_OFFSETS = [
  15 * 60 * 1000,
  2 * 60 * 60 * 1000,
  8 * 60 * 60 * 1000,
  18 * 60 * 60 * 1000,
];

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function getStorageKey(email, scope) {
  return `${STORAGE_PREFIX}:${scope}:${normalizeEmail(email)}`;
}

function readOptionalStorage(key) {
  try {
    const storedValue = window.localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : null;
  } catch {
    return null;
  }
}

function createJobKey({ company, title }) {
  return `${company}-${title}`.trim().toLowerCase();
}

function computeApplicationScore(job) {
  const source = createJobKey(job);
  const hash = source.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return 58 + (hash % 37);
}

function buildSeedApplications() {
  const now = Date.now();

  return applicationBoard.map((item, index) => ({
    ...item,
    id: item.id || `seed-application-${index + 1}`,
    jobKey: createJobKey(item),
    createdAt: now - (APPLICATION_TIME_OFFSETS[index] || APPLICATION_TIME_OFFSETS.at(-1)),
  }));
}

function buildSeedNotifications(applications) {
  const now = Date.now();
  const jobNotifications = applications.slice(0, 3).map((item, index) => ({
    id: `message-${item.id}`,
    channel: "message",
    title: `${item.status} update for ${item.title}`,
    detail: item.stageNote,
    link: "/applications",
    isRead: index === 2,
    createdAt: now - (NOTIFICATION_TIME_OFFSETS[index] || NOTIFICATION_TIME_OFFSETS.at(-1)),
  }));

  return jobNotifications;
}

function normalizeApplication(item, index) {
  return {
    ...item,
    id: item.id || `application-${index + 1}`,
    jobKey: item.jobKey || createJobKey(item),
    createdAt:
      typeof item.createdAt === "number"
        ? item.createdAt
        : Date.now() - (APPLICATION_TIME_OFFSETS[index] || APPLICATION_TIME_OFFSETS.at(-1)),
  };
}

function normalizeNotification(item, index) {
  return {
    ...item,
    id: item.id || `notification-${index + 1}`,
    channel: item.channel === "message" ? "message" : "alert",
    isRead: Boolean(item.isRead),
    createdAt:
      typeof item.createdAt === "number"
        ? item.createdAt
        : Date.now() - (NOTIFICATION_TIME_OFFSETS[index] || NOTIFICATION_TIME_OFFSETS.at(-1)),
  };
}

function formatRelativeTime(timestamp, now) {
  const diff = timestamp - now;
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const absDiff = Math.abs(diff);

  if (absDiff < minute) {
    return "Just now";
  }

  if (absDiff < hour) {
    const minutes = Math.round(absDiff / minute);
    return `${minutes}m ago`;
  }

  if (absDiff < day) {
    const hours = Math.round(absDiff / hour);
    return `${hours}h ago`;
  }

  const days = Math.round(absDiff / day);
  return `${days}d ago`;
}

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState({
    email: null,
    applications: [],
    notifications: [],
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!user?.email) {
      setWorkspace({
        email: null,
        applications: [],
        notifications: [],
      });
      return;
    }

    const normalizedEmail = normalizeEmail(user.email);
    const applicationsKey = getStorageKey(normalizedEmail, "applications");
    const notificationsKey = getStorageKey(normalizedEmail, "notifications");
    const seedApplications = buildSeedApplications();
    const storedApplications = readOptionalStorage(applicationsKey);
    const hydratedApplications = Array.isArray(storedApplications)
      ? storedApplications.map(normalizeApplication)
      : seedApplications;
    const seedNotifications = buildSeedNotifications(hydratedApplications);
    const storedNotifications = readOptionalStorage(notificationsKey);
    const hydratedNotifications = Array.isArray(storedNotifications)
      ? storedNotifications
          .map(normalizeNotification)
          .filter((notification) => !notification.link || ACTIVE_NOTIFICATION_LINKS.has(notification.link))
      : seedNotifications;

    setWorkspace({
      email: normalizedEmail,
      applications: hydratedApplications,
      notifications: hydratedNotifications,
    });
  }, [user?.email]);

  useEffect(() => {
    if (!workspace.email) {
      return;
    }

    window.localStorage.setItem(
      getStorageKey(workspace.email, "applications"),
      JSON.stringify(workspace.applications)
    );
    window.localStorage.setItem(
      getStorageKey(workspace.email, "notifications"),
      JSON.stringify(workspace.notifications)
    );
  }, [workspace]);

  useEffect(() => {
    if (!workspace.email) {
      return undefined;
    }

    const applicationsKey = getStorageKey(workspace.email, "applications");
    const notificationsKey = getStorageKey(workspace.email, "notifications");

    const syncWorkspace = (event) => {
      if (![applicationsKey, notificationsKey].includes(event.key)) {
        return;
      }

      const nextApplications = readOptionalStorage(applicationsKey);
      const nextNotifications = readOptionalStorage(notificationsKey);

      setWorkspace((currentWorkspace) => ({
        ...currentWorkspace,
        applications: Array.isArray(nextApplications)
          ? nextApplications.map(normalizeApplication)
          : currentWorkspace.applications,
        notifications: Array.isArray(nextNotifications)
          ? nextNotifications.map(normalizeNotification)
          : currentWorkspace.notifications,
      }));
    };

    window.addEventListener("storage", syncWorkspace);

    return () => {
      window.removeEventListener("storage", syncWorkspace);
    };
  }, [workspace.email]);

  const applyToJob = (job) => {
    let applyResult = { applied: false, application: null };

    setWorkspace((currentWorkspace) => {
      const existingApplication = currentWorkspace.applications.find(
        (entry) => entry.jobKey === createJobKey(job)
      );

      if (existingApplication) {
        applyResult = { applied: false, application: existingApplication };
        return currentWorkspace;
      }

      const createdAt = Date.now();
      const nextApplication = {
        id: `application-${createdAt}`,
        company: job.company,
        title: job.title,
        status: "Review",
        score: computeApplicationScore(job),
        stageNote: "Application received and queued for recruiter review",
        submittedAt: "Just now",
        createdAt,
        jobKey: createJobKey(job),
      };
      const nextNotification = {
        id: `message-${createdAt}`,
        channel: "message",
        title: `Application sent for ${job.title}`,
        detail: `Your ${job.company} application is now visible in the Applications page.`,
        link: "/applications",
        isRead: false,
        createdAt,
      };

      applyResult = {
        applied: true,
        application: nextApplication,
      };

      return {
        ...currentWorkspace,
        applications: [nextApplication, ...currentWorkspace.applications],
        notifications: [nextNotification, ...currentWorkspace.notifications],
      };
    });

    return applyResult;
  };

  const markNotificationRead = (notificationId) => {
    setWorkspace((currentWorkspace) => ({
      ...currentWorkspace,
      notifications: currentWorkspace.notifications.map((notification) =>
        notification.id === notificationId
          ? { ...notification, isRead: true }
          : notification
      ),
    }));
  };

  const markAllNotificationsRead = (channel) => {
    setWorkspace((currentWorkspace) => ({
      ...currentWorkspace,
      notifications: currentWorkspace.notifications.map((notification) =>
        channel && notification.channel !== channel
          ? notification
          : { ...notification, isRead: true }
      ),
    }));
  };

  const applications = [...workspace.applications]
    .sort((first, second) => second.createdAt - first.createdAt)
    .map((application) => ({
      ...application,
      submittedAtLabel: formatRelativeTime(application.createdAt, now),
    }));

  const notifications = [...workspace.notifications].sort(
    (first, second) => second.createdAt - first.createdAt
  );
  const messageNotifications = notifications
    .filter((notification) => notification.channel === "message")
    .map((notification) => ({
      ...notification,
      relativeTime: formatRelativeTime(notification.createdAt, now),
    }));
  const alertNotifications = notifications
    .filter((notification) => notification.channel === "alert")
    .map((notification) => ({
      ...notification,
      relativeTime: formatRelativeTime(notification.createdAt, now),
    }));

  const unreadMessageCount = messageNotifications.filter(
    (notification) => !notification.isRead
  ).length;
  const unreadAlertCount = alertNotifications.filter(
    (notification) => !notification.isRead
  ).length;

  const applicationStats = {
    total: applications.length,
    interview: applications.filter((item) => item.status === "Interview").length,
    offer: applications.filter((item) => item.status === "Offer").length,
    review: applications.filter((item) => item.status === "Review").length,
    rejected: applications.filter((item) => item.status === "Rejected").length,
    shortlisted: applications.filter(
      (item) => item.status !== "Rejected" && item.score >= 70
    ).length,
  };

  const hasAppliedToJob = (job) =>
    applications.some((entry) => entry.jobKey === createJobKey(job));

  return (
    <WorkspaceContext.Provider
      value={{
        applications,
        applicationStats,
        alertNotifications,
        applyToJob,
        hasAppliedToJob,
        markAllNotificationsRead,
        markNotificationRead,
        messageNotifications,
        unreadAlertCount,
        unreadMessageCount,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }

  return context;
}
