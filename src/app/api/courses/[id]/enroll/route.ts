import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { studentIds } = await req.json();

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json({ error: "studentIds array is required" }, { status: 400 });
    }

    const enrollments = await Promise.all(
      studentIds.map((studentId: string) =>
        db.enrollment.upsert({
          where: {
            studentId_courseId: { studentId, courseId: params.id },
          },
          create: { studentId, courseId: params.id },
          update: {},
        })
      )
    );

    return NextResponse.json({ enrolled: enrollments.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to enroll students" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { studentId } = await req.json();

    await db.enrollment.delete({
      where: {
        studentId_courseId: { studentId, courseId: params.id },
      },
    });

    return NextResponse.json({ message: "Student removed from course" });
  } catch {
    return NextResponse.json({ error: "Failed to remove enrollment" }, { status: 500 });
  }
}
