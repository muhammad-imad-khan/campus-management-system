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
  const assignmentId = searchParams.get("assignmentId");
  const studentId = searchParams.get("studentId");

  const where: any = {};
  if (assignmentId) where.assignmentId = assignmentId;
  if (session.user.role === "STUDENT") where.studentId = session.user.id;
  if (studentId && session.user.role !== "STUDENT") where.studentId = studentId;

  const submissions = await db.submission.findMany({
    where,
    include: {
      student: { select: { id: true, name: true, email: true } },
      assignment: {
        include: { course: { select: { id: true, name: true, code: true } } },
      },
    },
    orderBy: { submittedAt: "desc" },
  });

  return NextResponse.json(submissions);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "Only students can submit" }, { status: 403 });
  }

  try {
    const { assignmentId, content, fileUrl } = await req.json();

    if (!assignmentId) {
      return NextResponse.json({ error: "assignmentId is required" }, { status: 400 });
    }

    // Check if assignment exists and student is enrolled
    const assignment = await db.assignment.findUnique({
      where: { id: assignmentId },
      include: { course: { include: { enrollments: true } } },
    });

    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
    }

    const isEnrolled = assignment.course.enrollments.some(
      (e) => e.studentId === session.user.id
    );
    if (!isEnrolled) {
      return NextResponse.json({ error: "Not enrolled in this course" }, { status: 403 });
    }

    const submission = await db.submission.upsert({
      where: {
        studentId_assignmentId: {
          studentId: session.user.id,
          assignmentId,
        },
      },
      create: {
        studentId: session.user.id,
        assignmentId,
        content,
        fileUrl,
      },
      update: {
        content,
        fileUrl,
        submittedAt: new Date(),
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
