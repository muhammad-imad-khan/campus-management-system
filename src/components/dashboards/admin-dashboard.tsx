"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Users, BookOpen, MessageSquare } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface AdminDashboardProps {
  stats: {
    students: number;
    teachers: number;
    courses: number;
  };
  announcements: any[];
}

export function AdminDashboard({ stats, announcements }: AdminDashboardProps) {
  const statCards = [
    { title: "Total Students", value: stats.students, icon: GraduationCap, color: "text-blue-500" },
    { title: "Total Teachers", value: stats.teachers, icon: Users, color: "text-green-500" },
    { title: "Total Courses", value: stats.courses, icon: BookOpen, color: "text-purple-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of your campus</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Recent Announcements
          </CardTitle>
          <CardDescription>Latest announcements on campus</CardDescription>
        </CardHeader>
        <CardContent>
          {announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No announcements yet.</p>
          ) : (
            <div className="space-y-4">
              {announcements.map((a) => (
                <div key={a.id} className="border-b pb-3 last:border-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{a.title}</h4>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(a.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{a.content}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
