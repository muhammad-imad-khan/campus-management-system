"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, Clock, Save } from "lucide-react";
import { toast } from "sonner";
import { pusherClient } from "@/lib/pusher";

interface Course {
  id: string;
  name: string;
  code: string;
}

interface Student {
  id: string;
  name: string;
  email: string;
}

interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "LATE";
  student: { id: string; name: string; email: string };
  course: { id: string; name: string; code: string };
}

export default function AttendancePage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<Record<string, string>>({});
  const [existingRecords, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  const fetchCourses = useCallback(async () => {
    const res = await fetch("/api/courses?limit=100");
    const data = await res.json();
    setCourses(data.courses || []);
    setLoading(false);
  }, []);

  const fetchAttendance = useCallback(async () => {
    if (!selectedCourse) return;
    setLoading(true);
    const params = new URLSearchParams({ courseId: selectedCourse, date: selectedDate });
    const res = await fetch(`/api/attendance?${params}`);
    const data = await res.json();
    setExistingRecords(Array.isArray(data) ? data : []);

    const recordMap: Record<string, string> = {};
    if (Array.isArray(data)) {
      data.forEach((r: AttendanceRecord) => {
        recordMap[r.studentId] = r.status;
      });
    }
    setRecords(recordMap);
    setLoading(false);
  }, [selectedCourse, selectedDate]);

  const fetchEnrolledStudents = useCallback(async () => {
    if (!selectedCourse) return;
    const res = await fetch(`/api/courses/${selectedCourse}`);
    const data = await res.json();
    setStudents(
      data.enrollments?.map((e: any) => e.student) || []
    );
  }, [selectedCourse]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    if (selectedCourse) {
      fetchEnrolledStudents();
      fetchAttendance();
    }
  }, [selectedCourse, selectedDate, fetchEnrolledStudents, fetchAttendance]);

  // Real-time attendance updates
  useEffect(() => {
    if (!selectedCourse) return;
    const channel = pusherClient.subscribe(`course-${selectedCourse}`);
    channel.bind("attendance-update", () => {
      fetchAttendance();
    });
    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(`course-${selectedCourse}`);
    };
  }, [selectedCourse, fetchAttendance]);

  const handleStatusChange = (studentId: string, status: string) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    const attendanceRecords = Object.entries(records).map(([studentId, status]) => ({
      studentId,
      status,
    }));

    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: selectedCourse, records: attendanceRecords }),
      });

      if (res.ok) {
        toast.success("Attendance saved successfully");
        fetchAttendance();
      } else {
        toast.error("Failed to save attendance");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PRESENT":
        return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20"><CheckCircle className="mr-1 h-3 w-3" />Present</Badge>;
      case "ABSENT":
        return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/20"><XCircle className="mr-1 h-3 w-3" />Absent</Badge>;
      case "LATE":
        return <Badge className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20"><Clock className="mr-1 h-3 w-3" />Late</Badge>;
      default:
        return <Badge variant="outline">Not Marked</Badge>;
    }
  };

  // Student view: show their own attendance
  if (role === "STUDENT") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">My Attendance</h1>
          <p className="text-muted-foreground">View your attendance records</p>
        </div>
        <StudentAttendanceView userId={session?.user?.id} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Attendance</h1>
        <p className="text-muted-foreground">Mark and manage student attendance</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-full sm:w-64">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger>
              <SelectValue placeholder="Select a course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-48">
          <input
            type="date"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
        {(role === "TEACHER" || role === "ADMIN") && selectedCourse && (
          <Button onClick={handleSave} disabled={saving || students.length === 0}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Attendance"}
          </Button>
        )}
      </div>

      {!selectedCourse ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Select a course to manage attendance
          </CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="py-4">
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {courses.find((c) => c.id === selectedCourse)?.name} — {selectedDate}
            </CardTitle>
            <CardDescription>
              {students.length} students enrolled
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  {(role === "TEACHER" || role === "ADMIN") && <TableHead>Mark</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No students enrolled in this course
                    </TableCell>
                  </TableRow>
                ) : (
                  students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.name}</TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>{getStatusBadge(records[student.id] || "")}</TableCell>
                      {(role === "TEACHER" || role === "ADMIN") && (
                        <TableCell>
                          <Select
                            value={records[student.id] || ""}
                            onValueChange={(v) => handleStatusChange(student.id, v)}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PRESENT">Present</SelectItem>
                              <SelectItem value="ABSENT">Absent</SelectItem>
                              <SelectItem value="LATE">Late</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StudentAttendanceView({ userId }: { userId?: string }) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/attendance?studentId=${userId}`)
      .then((res) => res.json())
      .then((data) => {
        setRecords(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <Card>
        <CardContent className="py-4">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group by course
  const byCourse: Record<string, { course: any; records: AttendanceRecord[] }> = {};
  records.forEach((r) => {
    if (!byCourse[r.courseId]) {
      byCourse[r.courseId] = { course: r.course, records: [] };
    }
    byCourse[r.courseId].records.push(r);
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PRESENT":
        return <Badge className="bg-green-500/10 text-green-500"><CheckCircle className="mr-1 h-3 w-3" />Present</Badge>;
      case "ABSENT":
        return <Badge className="bg-red-500/10 text-red-500"><XCircle className="mr-1 h-3 w-3" />Absent</Badge>;
      case "LATE":
        return <Badge className="bg-yellow-500/10 text-yellow-500"><Clock className="mr-1 h-3 w-3" />Late</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {Object.keys(byCourse).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No attendance records found
          </CardContent>
        </Card>
      ) : (
        Object.entries(byCourse).map(([courseId, { course, records: courseRecords }]) => {
          const present = courseRecords.filter((r) => r.status === "PRESENT").length;
          const total = courseRecords.length;
          const pct = total > 0 ? Math.round((present / total) * 100) : 0;

          return (
            <Card key={courseId}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{course.name}</CardTitle>
                    <CardDescription>{course.code}</CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">{pct}%</p>
                    <p className="text-xs text-muted-foreground">{present}/{total} classes</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {courseRecords.slice(0, 10).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>{new Date(r.date).toLocaleDateString()}</TableCell>
                        <TableCell>{getStatusBadge(r.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
