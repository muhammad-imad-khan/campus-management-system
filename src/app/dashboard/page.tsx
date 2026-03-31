import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminDashboard } from "@/components/dashboards/admin-dashboard";
import { TeacherDashboard } from "@/components/dashboards/teacher-dashboard";
import { StudentDashboard } from "@/components/dashboards/student-dashboard";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;

  if (role === "ADMIN") {
    const [studentCount, teacherCount, courseCount, recentAnnouncements] =
      await Promise.all([
        db.user.count({ where: { role: "STUDENT" } }),
        db.user.count({ where: { role: "TEACHER" } }),
        db.course.count(),
        db.announcement.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);

    return (
      <AdminDashboard
        stats={{
          students: studentCount,
          teachers: teacherCount,
          courses: courseCount,
        }}
        announcements={recentAnnouncements}
      />
    );
  }

  if (role === "TEACHER") {
    const courses = await db.course.findMany({
      where: { teacherId: session?.user?.id },
      include: {
        enrollments: true,
        _count: { select: { enrollments: true, assignments: true } },
      },
    });
    const announcements = await db.announcement.findMany({
      where: { OR: [{ roleTarget: "TEACHER" }, { roleTarget: null }] },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return <TeacherDashboard courses={courses} announcements={announcements} />;
  }

  // Student
  const enrollments = await db.enrollment.findMany({
    where: { studentId: session?.user?.id },
    include: {
      course: {
        include: {
          teacher: { select: { name: true } },
          _count: { select: { assignments: true } },
        },
      },
    },
  });
  const recentGrades = await db.submission.findMany({
    where: { studentId: session?.user?.id, grade: { not: null } },
    include: { assignment: { include: { course: true } } },
    orderBy: { gradedAt: "desc" },
    take: 5,
  });
  const announcements = await db.announcement.findMany({
    where: { OR: [{ roleTarget: "STUDENT" }, { roleTarget: null }] },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <StudentDashboard
      enrollments={enrollments}
      recentGrades={recentGrades}
      announcements={announcements}
    />
  );
}
