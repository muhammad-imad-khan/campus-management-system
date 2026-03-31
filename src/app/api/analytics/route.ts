import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const [
    totalStudents,
    totalTeachers,
    totalCourses,
    totalEnrollments,
    attendanceStats,
    recentSubmissions,
    gradeDistribution,
  ] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }),
    db.user.count({ where: { role: "TEACHER" } }),
    db.course.count(),
    db.enrollment.count(),
    db.attendance.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    db.submission.count({ where: { grade: { not: null } } }),
    db.submission.findMany({
      where: { grade: { not: null } },
      select: { grade: true, assignment: { select: { maxGrade: true } } },
    }),
  ]);

  // Calculate grade ranges
  const gradeRanges = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  gradeDistribution.forEach((sub) => {
    const pct = ((sub.grade || 0) / sub.assignment.maxGrade) * 100;
    if (pct >= 90) gradeRanges.A++;
    else if (pct >= 80) gradeRanges.B++;
    else if (pct >= 70) gradeRanges.C++;
    else if (pct >= 60) gradeRanges.D++;
    else gradeRanges.F++;
  });

  // Attendance by month (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyAttendance = await db.attendance.findMany({
    where: { date: { gte: sixMonthsAgo } },
    select: { date: true, status: true },
  });

  const monthlyData: Record<string, { present: number; absent: number; late: number }> = {};
  monthlyAttendance.forEach((a) => {
    const month = a.date.toLocaleString("en-US", { month: "short", year: "numeric" });
    if (!monthlyData[month]) monthlyData[month] = { present: 0, absent: 0, late: 0 };
    if (a.status === "PRESENT") monthlyData[month].present++;
    else if (a.status === "ABSENT") monthlyData[month].absent++;
    else monthlyData[month].late++;
  });

  return NextResponse.json({
    overview: {
      totalStudents,
      totalTeachers,
      totalCourses,
      totalEnrollments,
      gradedSubmissions: recentSubmissions,
    },
    attendance: {
      stats: attendanceStats,
      monthly: Object.entries(monthlyData).map(([month, data]) => ({
        month,
        ...data,
      })),
    },
    grades: gradeRanges,
  });
}
