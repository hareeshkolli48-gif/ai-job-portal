import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  FiBell,
  FiChevronDown,
  FiCheck,
  FiEdit3,
  FiFileText,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiMessageCircle,
  FiSearch,
  FiUser,
  FiX,
} from "react-icons/fi";
import { FaRegCommentDots } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

const navigationItems = [
  { label: "Dashboard", path: "/dashboard", icon: FiGrid },
  { label: "Search Job", path: "/search-job", icon: FiSearch },
  { label: "Applications", path: "/applications", icon: FiFileText },
  { label: "AI Chatbot", path: "/ai-chatbot", icon: FiMessageCircle },
  { label: "AI Resume Builder", path: "/ai-resume-builder", icon: FiEdit3 },
  { label: "Profile", path: "/profile", icon: FiUser },
];

const pageTitles = {
  "/dashboard": "Dashboard",
  "/search-job": "Search Job",
  "/applications": "Applications",
  "/ai-chatbot": "AI Chatbot",
  "/ai-resume-builder": "AI Resume Builder",
  "/profile": "Profile",
};

function PortalLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const {
    alertNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    messageNotifications,
    unreadAlertCount,
    unreadMessageCount,
  } = useWorkspace();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const accountMenuRef = useRef(null);
  const messageMenuRef = useRef(null);
  const alertMenuRef = useRef(null);
  const searchQuery = "";

  useEffect(() => {
    setIsSidebarOpen(false);
    setOpenMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      const clickedInsideKnownMenu =
        accountMenuRef.current?.contains(event.target) ||
        messageMenuRef.current?.contains(event.target) ||
        alertMenuRef.current?.contains(event.target);

      if (!clickedInsideKnownMenu) {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const handleSignOut = () => {
    setOpenMenu(null);
    signOut();
    navigate("/signin", { replace: true });
  };

  const toggleMenu = (menuName) => {
    setOpenMenu((currentMenu) => (currentMenu === menuName ? null : menuName));
  };

  const initials = (user?.name || "JD")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleNotificationSelect = (notification) => {
    markNotificationRead(notification.id);
    setOpenMenu(null);

    if (notification.link) {
      navigate(notification.link);
    }
  };

  return (
    <div className={`portal-shell ${isSidebarOpen ? "sidebar-open" : ""}`}>
      <button
        aria-label="Close sidebar"
        className={`portal-overlay ${isSidebarOpen ? "is-visible" : ""}`}
        onClick={() => setIsSidebarOpen(false)}
        type="button"
      />

      <aside className="portal-sidebar">
        <div className="portal-sidebar__header">
          <div className="brand-mark">J</div>
          <div>
            <h2>Jobie</h2>
            <p>Job Portal</p>
          </div>

          <button
            aria-label="Close menu"
            className="sidebar-close"
            onClick={() => setIsSidebarOpen(false)}
            type="button"
          >
            <FiX />
          </button>
        </div>

        <nav className="portal-nav">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                className={({ isActive }) => `portal-nav__link ${isActive ? "is-active" : ""}`}
                key={item.path}
                to={item.path}
              >
                <span className="portal-nav__icon">
                  <Icon />
                </span>
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="portal-sidebar__footer">
          <button className="logout-button" onClick={handleSignOut} type="button">
            <FiLogOut />
            Sign out
          </button>
        </div>
      </aside>

      <div className="portal-main-column">
        <header className="portal-topbar">
          <div className="portal-topbar__left">
            <button
              aria-label="Open menu"
              className="icon-button menu-button"
              onClick={() => setIsSidebarOpen(true)}
              type="button"
            >
              <FiMenu />
            </button>

            <div>
              <p className="topbar-kicker">Workspace overview</p>
              <h1>{pageTitles[location.pathname] || "Dashboard"}</h1>
            </div>
          </div>

          <div className="portal-topbar__right">
            <div className="portal-topbar__actions">
              <div className="topbar-menu" ref={messageMenuRef}>
                <button
                  aria-expanded={openMenu === "messages"}
                  className={`notification-button ${openMenu === "messages" ? "is-open" : ""}`}
                  onClick={() => toggleMenu("messages")}
                  type="button"
                >
                  <FaRegCommentDots />
                  {unreadMessageCount ? (
                    <span className="notification-button__badge">{unreadMessageCount}</span>
                  ) : null}
                </button>

                {openMenu === "messages" ? (
                  <div className="topbar-dropdown">
                    <div className="topbar-dropdown__header">
                      <div>
                        <strong>Job Updates</strong>
                        <span>Live changes from this user's applications</span>
                      </div>

                      <button
                        className="topbar-dropdown__action"
                        onClick={() => markAllNotificationsRead("message")}
                        type="button"
                      >
                        <FiCheck />
                        Mark all read
                      </button>
                    </div>

                    <div className="topbar-dropdown__list">
                      {messageNotifications.length ? (
                        messageNotifications.map((notification) => (
                          <button
                            className={`topbar-dropdown__item ${
                              notification.isRead ? "" : "is-unread"
                            }`}
                            key={notification.id}
                            onClick={() => handleNotificationSelect(notification)}
                            type="button"
                          >
                            <strong>{notification.title}</strong>
                            <span>{notification.detail}</span>
                            <em>{notification.relativeTime}</em>
                          </button>
                        ))
                      ) : (
                        <div className="topbar-dropdown__empty">
                          <strong>No job updates yet</strong>
                          <span>Apply to a role and your live updates will appear here.</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="topbar-menu" ref={alertMenuRef}>
                <button
                  aria-expanded={openMenu === "alerts"}
                  className={`notification-button ${openMenu === "alerts" ? "is-open" : ""}`}
                  onClick={() => toggleMenu("alerts")}
                  type="button"
                >
                  <FiBell />
                  {unreadAlertCount ? (
                    <span className="notification-button__badge">{unreadAlertCount}</span>
                  ) : null}
                </button>

                {openMenu === "alerts" ? (
                  <div className="topbar-dropdown">
                    <div className="topbar-dropdown__header">
                      <div>
                        <strong>Notifications</strong>
                        <span>Dashboard alerts curated for this user</span>
                      </div>

                      <button
                        className="topbar-dropdown__action"
                        onClick={() => markAllNotificationsRead("alert")}
                        type="button"
                      >
                        <FiCheck />
                        Mark all read
                      </button>
                    </div>

                    <div className="topbar-dropdown__list">
                      {alertNotifications.length ? (
                        alertNotifications.map((notification) => (
                          <button
                            className={`topbar-dropdown__item ${
                              notification.isRead ? "" : "is-unread"
                            }`}
                            key={notification.id}
                            onClick={() => handleNotificationSelect(notification)}
                            type="button"
                          >
                            <strong>{notification.title}</strong>
                            <span>{notification.detail}</span>
                            <em>{notification.relativeTime}</em>
                          </button>
                        ))
                      ) : (
                        <div className="topbar-dropdown__empty">
                          <strong>No alerts waiting</strong>
                          <span>Your latest dashboard updates will appear here.</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="account-menu" ref={accountMenuRef}>
              <button
                aria-expanded={openMenu === "account"}
                className={`profile-chip ${openMenu === "account" ? "is-open" : ""}`}
                onClick={() => toggleMenu("account")}
                type="button"
              >
                <div className="profile-avatar">{initials}</div>
                <div className="profile-chip__text">
                  <strong>{user?.name}</strong>
                  <span>{user?.title || "User"}</span>
                </div>
                <FiChevronDown className="profile-chip__chevron" />
              </button>

              {openMenu === "account" ? (
                <div className="account-menu__dropdown">
                  <div className="account-menu__header">
                    <strong>{user?.name}</strong>
                    <span>@{user?.username || "account"}</span>
                    <em>Live session active</em>
                  </div>

                  <button
                    className="account-menu__item"
                    onClick={() => {
                      setOpenMenu(null);
                      navigate("/profile");
                    }}
                    type="button"
                  >
                    <FiUser />
                    My Profile
                  </button>

                  <button className="account-menu__item is-danger" onClick={handleSignOut} type="button">
                    <FiLogOut />
                    Logout Account
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="portal-content">
          <Outlet context={{ searchQuery, user }} />
        </main>
      </div>
    </div>
  );
}

export default PortalLayout;
