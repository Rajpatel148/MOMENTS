import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { getApiErrorMessage } from "../../services/apiClient";

type LayoutType = "public" | "user" | "admin";

interface NavigationItem {
  label: string;
  to: string;
}

const navigation: Record<LayoutType, NavigationItem[]> = {
  public: [
    { label: "Events", to: "#events" },
    { label: "Log in", to: "/login" },
    { label: "Sign up", to: "/signup" },
  ],
  user: [
    { label: "Browse events", to: "/dashboard" },
    { label: "My tickets", to: "/my-tickets" },
    { label: "Me", to: "/account" },
  ],
  admin: [
    { label: "Dashboard", to: "/admin/dashboard" },
    { label: "Add event", to: "/admin/events/new" },
  ],
};

function LogoutButton() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout request failed:", error);
      navigate("/login", {
        replace: true,
        state: { logoutError: getApiErrorMessage(error) },
      });
    }
  }

  return (
    <button className="secondary-button" type="button" onClick={handleLogout}>
      Log out
    </button>
  );
}

function AppFooter({ type }: { type: "public" | "user" }) {
  const isAuthenticated = type === "user";
  const eventsLink = isAuthenticated
    ? { label: "Events", to: "/dashboard" }
    : { label: "Events", to: "/#events" };
  const accountLinks = isAuthenticated
    ? [
        { label: "My tickets", to: "/my-tickets" },
        { label: "Account", to: "/account" },
      ]
    : [
        { label: "Log in", to: "/login" },
        { label: "Sign up", to: "/signup" },
      ];

  return (
     <footer className="public-footer">
  <div className="page-container">
    {/* Main Footer */}
    <div className="public-footer__main">

      {/* Brand */}
      <div className="public-footer__brand">
        <Link className="public-footer__wordmark" to="/">
          <img
            className="public-footer__logo"
            src="/favicon.png"
            alt="Moments logo"
          />
          <span>MOMENTS</span>
        </Link>

        <p className="public-footer__tagline">
          Find your next memory.
        </p>
      </div>

      {/* Explore Links */}
      <nav
        className="public-footer__column"
        aria-label="Explore"
      >
        <h2>Explore</h2>

        <Link to={eventsLink.to}>
          {eventsLink.label}
        </Link>

        <Link to="/#about">
          About us
        </Link>
      </nav>

      {/* Account Links */}
      <nav
        className="public-footer__column"
        aria-label="Your account"
      >
        <h2>Your account</h2>

        {accountLinks.map((item) => (
          <Link key={item.to} to={item.to}>
            {item.label}
          </Link>
        ))}
      </nav>

    </div>

    {/* Footer Bottom */}
    <div className="public-footer__bottom">
      <span>
        © {new Date().getFullYear()} MOMENTS. All rights reserved.
      </span>

      <span>
        Make room for a good event.
      </span>
    </div>
  </div>
</footer>
  );
}

function LayoutShell({ type }: { type: LayoutType }) {
  const links = navigation[type];
  const location = useLocation();
  const isAuthenticatedLayout = type !== "public";
  const isPublicAuthPage =
    type === "public" &&
    (location.pathname === "/login" || location.pathname === "/signup");
  const isEventDetailsPage =
    type === "user" && location.pathname.startsWith("/events/");
  const brandPath =
    type === "public"
      ? "/"
      : type === "user"
        ? "/dashboard"
        : "/admin/dashboard";

  return (
    <>
      <header
        className={
          isPublicAuthPage
            ? "public-auth-header"
            : isEventDetailsPage
              ? "event-details-header"
              : ""
        }
      >
        <nav
          className="page-container flex flex-wrap items-center justify-between gap-base py-base"
          aria-label="Primary navigation"
          data-layout={type}
        >
          <Link
            className="font-display no-underline flex items-center font-extrabold text-2xl"
            to={brandPath}
          >
            <img
              src="/favicon.png"
              alt="Moments logo"
              className="w-9 h-9 object-contain"
            />
            MOMENTS
          </Link>
          <div className="flex flex-wrap items-center gap-base">
            {links.map((item) => (
              <Link
                className={
                  type === "public" && item.to === "/signup"
                    ? "secondary-button"
                    : "nav-link"
                }
                key={item.to}
                to={item.to}
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticatedLayout && <LogoutButton />}
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      {type !== "admin" && <AppFooter type={type} />}
    </>
  );
}

export function PublicLayout() {
  return <LayoutShell type="public" />;
}

export function UserLayout() {
  return <LayoutShell type="user" />;
}

export function AdminLayout() {
  return <LayoutShell type="admin" />;
}
