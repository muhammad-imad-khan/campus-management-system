import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");
  const date = searchParams.get("date");
  const studentId = searchParams.get("studentId");

  const where: any = {};
  if (courseId) where.courseId = courseId;
  if (studentId) where.studentId = studentId;
  if (session.user.role === "STUDENT") where.studentId = session.user.id;
  if (date) {
    const d = new Date(date);
    where.date = {
      gte: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      lt: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1),
    };
  }

  const attendances = await db.attendance.findMany({
    where,
    include: {
      student: { select: { id: true, name: true, email: true } },
      course: { select: { id: true, name: true, code: true } },
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(attendances);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "TEACHER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { courseId, records } = await req.json();

    if (!courseId || !Array.isArray(records)) {
      return NextResponse.json({ error: "courseId and records array required" }, { status: 400 });
    }

    // Verify teacher teaches this course
    if (session.user.role === "TEACHER") {
      const course = await db.course.findFirst({
        where: { id: courseId, teacherId: session.user.id },
      });
      if (!course) {
        return NextResponse.json({ error: "Not authorized for this course" }, { status: 403 });
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const results = await Promise.all(
      records.map((record: { studentId: string; status: string }) =>
        db.attendance.upsert({
          where: {
            studentId_courseId_date: {
              studentId: record.studentId,
              courseId,
              date: today,
            },
          },
          create: {
            studentId: record.studentId,
            courseId,
            date: today,
            status: record.status as any,
          },
          update: {
            status: record.status as any,
          },
        })
      )
    );

    // Real-time update via Pusher
    await pusherServer.trigger(`course-${courseId}`, "attendance-update", {
      courseId,
      date: today.toISOString(),
      records: results,
    });

    // Notify students
    for (const record of records) {
      await pusherServer.trigger(`user-${record.studentId}`, "new-notification", {
        id: `att-${Date.now()}-${record.studentId}`,
        title: "Attendance Marked",
        message: `Your attendance has been marked as ${record.status}`,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ marked: results.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to mark attendance" }, { status: 500 });
  }
}
