import { NavLink, Outlet } from "react-router-dom";
import { Flame, LayoutDashboard, Upload, Ticket, Users, Building2, PlusCircle, Sun, Moon, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Дашборд" },
  { to: "/import", icon: Upload, label: "Импорт CSV" },
  { to: "/tickets", icon: Ticket, label: "Обращения" },
  { to: "/tickets/process", icon: PlusCircle, label: "Новое обращение" },
  { to: "/managers", icon: Users, label: "Менеджеры" },
  { to: "/business-units", icon: Building2, label: "Офисы" },
  { to: "/map", icon: MapPin, label: "Карта срочности" },
];

export default function AppLayout() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col border-r border-border bg-sidebar">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <Flame className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold tracking-tight fire-text">F.I.R.E.</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-white">Freedom Intelligent</p>
            <p className="text-xs text-white">Routing Engine v1.0</p>
          </div>
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-md p-1.5 text-white transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Переключить тему"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-60 flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
