import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { announcementSchema } from "@/lib/validations";
import { pusherServer } from "@/lib/pusher";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");

  const where: any = {};
  if (session.user.role !== "ADMIN") {
    where.OR = [{ roleTarget: session.user.role }, { roleTarget: null }];
  }

  const [announcements, total] = await Promise.all([
    db.announcement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.announcement.count({ where }),
  ]);

  return NextResponse.json({ announcements, total, pages: Math.ceil(total / limit) });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !["ADMIN", "TEACHER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = announcementSchema.parse(body);

    const announcement = await db.announcement.create({
      data: {
        title: data.title,
        content: data.content,
        roleTarget: data.roleTarget || null,
        authorId: session.user.id,
      },
    });

    // Notify relevant users
    const targetWhere: any = {};
    if (data.roleTarget) {
      targetWhere.role = data.roleTarget;
    }

    const targetUsers = await db.user.findMany({
      where: targetWhere,
      select: { id: true },
    });

    // Create notifications
    await db.notification.createMany({
      data: targetUsers.map((u) => ({
        userId: u.id,
        title: "New Announcement",
        message: data.title,
        link: "/dashboard/announcements",
      })),
    });

    // Push real-time
    const channel = data.roleTarget
      ? `role-${data.roleTarget.toLowerCase()}`
      : "announcements";

    await pusherServer.trigger(channel, "new-announcement", announcement);

    // Also push to individual users
    for (const user of targetUsers) {
      await pusherServer.trigger(`user-${user.id}`, "new-notification", {
        id: `ann-${Date.now()}-${user.id}`,
        title: "New Announcement",
        message: data.title,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(announcement, { status: 201 });
  } catch (error: any) {
    if (error?.name === "ZodError") {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
