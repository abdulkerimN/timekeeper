
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  AlarmClock,
  Bell,
  Timer,
  X,
  Clock3,
} from "lucide-react";

interface SidebarProps {
  mobileOpen: boolean;
  closeMobile: () => void;
}

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Calendar", path: "/calendar", icon: Calendar },
  { name: "My Schedule", path: "/schedule", icon: CalendarDays },
  { name: "Deadlines", path: "/deadlines", icon: AlarmClock },
  { name: "Focus Mode", path: "/focus", icon: Timer },
  { name: "Notifications", path: "/notifications", icon: Bell },
];

export default function Sidebar({
  mobileOpen,
  closeMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-border bg-surface px-5 py-5 transition-all duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Logo and Brand */}
        <div className="mb-9 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
              <Clock3 size={25} strokeWidth={2.4} />
            </div>

            <div>
              <h1 className="font-heading text-xl font-extrabold tracking-tight text-foreground">
                TimeKeeper
              </h1>

              <p className="text-xs text-muted">
                Make every moment count
              </p>
            </div>
          </div>

          <button
            onClick={closeMobile}
            className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Heading */}
        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[1.5px] text-muted">
          Workspace
        </p>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeMobile}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-brand/15 text-brand-dark dark:text-brand"
                      : "text-muted hover:bg-surface-secondary hover:text-foreground"
                  }`
                }
              >
                <Icon
                  size={19}
                  strokeWidth={2}
                  className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                />

                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-center text-[11px] font-medium text-muted">
            Make every moment meaningful.
          </p>

          <p className="mt-1 text-center text-[10px] text-muted/70">
            AbdulkerimN © 2026
          </p>
        </div>
      </aside>
    </>
  );
}
