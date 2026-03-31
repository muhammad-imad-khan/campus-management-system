"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { CampusLogo } from "@/components/campus-logo";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Calendar,
  Bell,
  FileText,
  GraduationCap,
  BarChart3,
  CheckSquare,
  Upload,
  MessageSquare,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const adminNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Students", href: "/dashboard/students", icon: GraduationCap },
  { title: "Teachers", href: "/dashboard/teachers", icon: Users },
  { title: "Courses", href: "/dashboard/courses", icon: BookOpen },
  { title: "Attendance", href: "/dashboard/attendance", icon: CheckSquare },
  { title: "Assignments", href: "/dashboard/assignments", icon: FileText },
  { title: "Announcements", href: "/dashboard/announcements", icon: MessageSquare },
  { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
];

const teacherNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "My Courses", href: "/dashboard/courses", icon: BookOpen },
  { title: "Attendance", href: "/dashboard/attendance", icon: CheckSquare },
  { title: "Assignments", href: "/dashboard/assignments", icon: FileText },
  { title: "Submissions", href: "/dashboard/submissions", icon: Upload },
  { title: "Announcements", href: "/dashboard/announcements", icon: MessageSquare },
];

const studentNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "My Courses", href: "/dashboard/courses", icon: BookOpen },
  { title: "Timetable", href: "/dashboard/timetable", icon: Calendar },
  { title: "Attendance", href: "/dashboard/attendance", icon: CheckSquare },
  { title: "Assignments", href: "/dashboard/assignments", icon: FileText },
  { title: "Grades", href: "/dashboard/grades", icon: ClipboardList },
  { title: "Announcements", href: "/dashboard/announcements", icon: MessageSquare },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  const role = session?.user?.role;
  const navItems =
    role === "ADMIN" ? adminNav : role === "TEACHER" ? teacherNav : studentNav;

  return (
    <>
      {/* Mobile toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={() => setOpen(!open)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen w-64 border-r bg-card transition-transform md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center border-b px-6 gap-3">
          <div className="flex items-center justify-center">
            <CampusLogo className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold">CampusMS</h1>
            <p className="text-xs text-muted-foreground">Management System</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-4">
          <div className="flex items-center gap-3 px-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
              {session?.user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="flex-1 truncate">
              <p className="text-sm font-medium truncate">{session?.user?.name}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {role?.toLowerCase()}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
