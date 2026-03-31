import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password@123", 12);

  await db.notification.deleteMany();
  await db.submission.deleteMany();
  await db.assignment.deleteMany();
  await db.attendance.deleteMany();
  await db.enrollment.deleteMany();
  await db.course.deleteMany();
  await db.announcement.deleteMany();
  await db.session.deleteMany();
  await db.account.deleteMany();
  await db.user.deleteMany();

  const admin = await db.user.create({
    data: {
      name: "Campus Admin",
      email: "admin@campus.local",
      role: "ADMIN",
      hashedPassword: passwordHash,
    },
  });

  const teachers = await Promise.all(
    [
      { name: "Ayesha Khan", email: "ayesha.teacher@campus.local" },
      { name: "Bilal Ahmed", email: "bilal.teacher@campus.local" },
      { name: "Fatima Noor", email: "fatima.teacher@campus.local" },
    ].map((teacher) =>
      db.user.create({
        data: {
          ...teacher,
          role: "TEACHER",
          hashedPassword: passwordHash,
        },
      })
    )
  );

  const students = await Promise.all(
    Array.from({ length: 12 }).map((_, i) =>
      db.user.create({
        data: {
          name: `Student ${i + 1}`,
          email: `student${i + 1}@campus.local`,
          role: "STUDENT",
          hashedPassword: passwordHash,
        },
      })
    )
  );

  const courses = await Promise.all([
    db.course.create({
      data: {
        name: "Data Structures",
        code: "CS201",
        description: "Core course on data structures and complexity",
        schedule: "Mon/Wed 09:00-10:30",
        room: "B-201",
        teacherId: teachers[0].id,
      },
    }),
    db.course.create({
      data: {
        name: "Database Systems",
        code: "CS305",
        description: "Relational design, SQL, and transactions",
        schedule: "Tue/Thu 11:00-12:30",
        room: "Lab-3",
        teacherId: teachers[1].id,
      },
    }),
    db.course.create({
      data: {
        name: "Operating Systems",
        code: "CS330",
        description: "Processes, memory, synchronization",
        schedule: "Fri 14:00-17:00",
        room: "A-110",
        teacherId: teachers[2].id,
      },
    }),
  ]);

  for (const course of courses) {
    const targets = students.slice(0, 8);
    await db.enrollment.createMany({
      data: targets.map((student) => ({
        studentId: student.id,
        courseId: course.id,
      })),
    });
  }

  const assignments = await Promise.all([
    db.assignment.create({
      data: {
        title: "Linked List Lab",
        description: "Implement singly and doubly linked lists",
        courseId: courses[0].id,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        maxGrade: 100,
      },
    }),
    db.assignment.create({
      data: {
        title: "SQL Query Set",
        description: "Solve 20 SQL problems from the worksheet",
        courseId: courses[1].id,
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        maxGrade: 100,
      },
    }),
    db.assignment.create({
      data: {
        title: "Process Scheduling Report",
        description: "Analyze FCFS, SJF, and Round Robin",
        courseId: courses[2].id,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        maxGrade: 100,
      },
    }),
  ]);

  for (const student of students.slice(0, 8)) {
    for (const assignment of assignments) {
      const grade = Math.floor(Math.random() * 31) + 65;
      await db.submission.create({
        data: {
          studentId: student.id,
          assignmentId: assignment.id,
          content: "Submission completed and attached.",
          fileUrl: "https://example.com/files/sample-assignment.pdf",
          grade,
          feedback: grade >= 85 ? "Excellent work" : "Good effort, keep improving",
          gradedAt: new Date(),
        },
      });
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const course of courses) {
    const enrollments = await db.enrollment.findMany({ where: { courseId: course.id } });
    for (const enrollment of enrollments) {
      const statusPool = ["PRESENT", "PRESENT", "LATE", "ABSENT"];
      const status = statusPool[Math.floor(Math.random() * statusPool.length)];
      await db.attendance.create({
        data: {
          studentId: enrollment.studentId,
          courseId: course.id,
          date: today,
          status,
        },
      });
    }
  }

  await db.announcement.createMany({
    data: [
      {
        title: "Welcome to Spring Semester",
        content: "Classes begin next Monday. Check your timetable in the dashboard.",
        roleTarget: null,
        authorId: admin.id,
      },
      {
        title: "Teacher Meeting",
        content: "Faculty meeting scheduled for Friday at 3 PM in Conference Hall.",
        roleTarget: "TEACHER",
        authorId: admin.id,
      },
      {
        title: "Assignment Submission Window",
        content: "Upload your assignment files before due dates to avoid late penalties.",
        roleTarget: "STUDENT",
        authorId: teachers[0].id,
      },
    ],
  });

  const notifications = students.slice(0, 8).map((student) => ({
    userId: student.id,
    title: "New Assignment",
    message: "You have new assignments pending in your courses.",
    link: "/dashboard/assignments",
  }));

  await db.notification.createMany({ data: notifications });

  console.log("Seed completed successfully");
  console.log("Admin: admin@campus.local / Password@123");
  console.log("Teacher: ayesha.teacher@campus.local / Password@123");
  console.log("Student: student1@campus.local / Password@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
