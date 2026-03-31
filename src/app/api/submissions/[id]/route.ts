import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "TEACHER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { grade, feedback } = await req.json();

    const submission = await db.submission.update({
      where: { id: params.id },
      data: {
        grade,
        feedback,
        gradedAt: new Date(),
      },
      include: {
        student: { select: { id: true, name: true } },
        assignment: { select: { title: true } },
      },
    });

    // Notify student about grading
    await pusherServer.trigger(`user-${submission.studentId}`, "new-notification", {
      id: `grade-${Date.now()}`,
      title: "Assignment Graded",
      message: `Your submission for "${submission.assignment.title}" has been graded: ${grade}`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    await db.notification.create({
      data: {
        userId: submission.studentId,
        title: "Assignment Graded",
        message: `Your submission for "${submission.assignment.title}" has been graded: ${grade}`,
        link: "/dashboard/grades",
      },
    });

    return NextResponse.json(submission);
  } catch {
    return NextResponse.json({ error: "Failed to grade submission" }, { status: 500 });
  }
}
