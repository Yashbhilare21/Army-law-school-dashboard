import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Clock,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";

const sidebarItems = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Student Details", url: "/admin/students", icon: Users },
  { title: "Timetable", url: "/admin/timetable", icon: Calendar },
  { title: "Attendance", url: "/admin/attendance", icon: Clock },
  { title: "Reports", url: "/admin/reports", icon: BarChart3 },
  { title: "Settings", url: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={cn(
      "bg-sidebar border-r border-sidebar-border transition-smooth relative",
      collapsed ? "w-16" : "w-64"
    )}>
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <div className="flex items-center gap-3">
              {/* CLEANED CONTAINER: No background, no border. Logo image stands alone. */}
              <div className="flex items-center justify-center">
                <img
                  src="/ncs-logo.png" // Using your specified NCS logo path
                  alt="NCS Logo"
                  className="w-8 h-8" // Ensure logo takes up the space intended
                />
              </div>

              <div>
                {/* REVERTED TEXT to the original branding */}
                <h2 className="font-semibold text-sidebar-foreground">Army Law College</h2>
                <p className="text-xs text-sidebar-foreground/70">Admin Panel</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            // --- FIX APPLIED HERE ---
            // Added explicit transition-transform and used a rotation class based on state
            className={cn(
                "p-2 rounded-lg hover:bg-sidebar-accent transition-transform duration-300 ease-in-out",
                collapsed ? "rotate-0" : "rotate-180" // Rotates 180 degrees when expanded, 0 when collapsed
            )}
          >
            {collapsed ? (
              <Menu className="w-4 h-4 text-sidebar-foreground" />
            ) : (
              <X className="w-4 h-4 text-sidebar-foreground" />
            )}
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2">
        {sidebarItems.map((item) => (
          <NavLink
            key={item.title}
            to={item.url}
            end
            className={({ isActive }) =>
              cn(
                "sidebar-item",
                isActive && "sidebar-item-active",
                collapsed && "justify-center"
              )
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="font-medium">{item.title}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="absolute bottom-4 left-4 right-4 space-y-2">
        <button className={cn(
          "sidebar-item w-full hover:bg-destructive/10 hover:text-destructive",
          collapsed && "justify-center"
        )}>
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="font-medium">Logout</span>}
        </button>
      </div>
    </div>
  );
}