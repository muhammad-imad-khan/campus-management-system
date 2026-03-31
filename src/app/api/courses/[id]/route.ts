import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const course = await db.course.findUnique({
    where: { id: params.id },
    include: {
      teacher: { select: { id: true, name: true, email: true } },
      enrollments: {
        include: { student: { select: { id: true, name: true, email: true } } },
      },
      assignments: { orderBy: { dueDate: "desc" } },
      _count: { select: { enrollments: true, assignments: true, attendances: true } },
    },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json(course);
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const course = await db.course.update({
      where: { id: params.id },
      data: {
        name: body.name,
        code: body.code,
        description: body.description,
        schedule: body.schedule,
        room: body.room,
        teacherId: body.teacherId || null,
      },
    });

    return NextResponse.json(course);
  } catch {
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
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
    await db.course.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Course deleted" });
  } catch {
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 });
  }
}
