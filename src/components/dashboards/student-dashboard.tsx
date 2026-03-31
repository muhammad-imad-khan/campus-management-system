"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, ClipboardList, Calendar, MessageSquare } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface StudentDashboardProps {
  enrollments: any[];
  recentGrades: any[];
  announcements: any[];
}

export function StudentDashboard({ enrollments, recentGrades, announcements }: StudentDashboardProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Student Dashboard</h1>
        <p className="text-muted-foreground">Your courses, grades, and updates</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enrolled Courses</CardTitle>
            <BookOpen className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{enrollments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Assignments</CardTitle>
            <ClipboardList className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {enrollments.reduce((acc: number, e: any) => acc + (e.course?._count?.assignments ?? 0), 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Graded Submissions</CardTitle>
            <Calendar className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentGrades.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>My Courses</CardTitle>
            <CardDescription>Courses you are enrolled in</CardDescription>
          </CardHeader>
          <CardContent>
            {enrollments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Not enrolled in any courses yet.</p>
            ) : (
              <div className="space-y-3">
                {enrollments.map((enrollment: any) => (
                  <div key={enrollment.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{enrollment.course.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {enrollment.course.code} · {enrollment.course.teacher?.name || "No teacher"}
                      </p>
                      {enrollment.course.schedule && (
                        <p className="text-xs text-muted-foreground">{enrollment.course.schedule}</p>
                      )}
                    </div>
                    <Badge variant="secondary">{enrollment.course._count?.assignments ?? 0} tasks</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Grades</CardTitle>
              <CardDescription>Your latest graded submissions</CardDescription>
            </CardHeader>
            <CardContent>
              {recentGrades.length === 0 ? (
                <p className="text-sm text-muted-foreground">No grades yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentGrades.map((sub: any) => (
                    <div key={sub.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <p className="font-medium text-sm">{sub.assignment.title}</p>
                        <p className="text-xs text-muted-foreground">{sub.assignment.course.name}</p>
                      </div>
                      <Badge variant={sub.grade >= 70 ? "success" : sub.grade >= 50 ? "warning" : "destructive"}>
                        {sub.grade}/{sub.assignment.maxGrade}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Announcements
              </CardTitle>
            </CardHeader>
            <CardContent>
              {announcements.length === 0 ? (
                <p className="text-sm text-muted-foreground">No announcements.</p>
              ) : (
                <div className="space-y-3">
                  {announcements.map((a: any) => (
                    <div key={a.id} className="border-b pb-3 last:border-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{a.title}</h4>
                        <span className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{a.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
