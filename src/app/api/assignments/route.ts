import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { assignmentSchema } from "@/lib/validations";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");

  const where: any = {};
  if (courseId) where.courseId = courseId;

  if (session.user.role === "TEACHER") {
    where.course = { teacherId: session.user.id };
  } else if (session.user.role === "STUDENT") {
    where.course = { enrollments: { some: { studentId: session.user.id } } };
  }

  const [assignments, total] = await Promise.all([
    db.assignment.findMany({
      where,
      include: {
        course: { select: { id: true, name: true, code: true } },
        _count: { select: { submissions: true } },
      },
      orderBy: { dueDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.assignment.count({ where }),
  ]);

  return NextResponse.json({ assignments, total, pages: Math.ceil(total / limit) });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "TEACHER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = assignmentSchema.parse(body);

    // Verify teacher teaches this course
    if (session.user.role === "TEACHER") {
      const course = await db.course.findFirst({
        where: { id: data.courseId, teacherId: session.user.id },
      });
      if (!course) {
        return NextResponse.json({ error: "Not authorized for this course" }, { status: 403 });
      }
    }

    const assignment = await db.assignment.create({
      data: {
        title: data.title,
        description: data.description,
        courseId: data.courseId,
        dueDate: new Date(data.dueDate),
        maxGrade: data.maxGrade,
      },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
