"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarClock, FileText, Plus, Trash2, UploadCloud } from "lucide-react";

interface Course {
  id: string;
  name: string;
  code: string;
}

interface Assignment {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  maxGrade: number;
  course: Course;
  _count: { submissions: number };
}

export default function AssignmentsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const canManage = role === "ADMIN" || role === "TEACHER";

  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    dueDate: "",
    courseId: "",
    maxGrade: 100,
  });

  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissionData, setSubmissionData] = useState({ content: "", fileUrl: "" });

  const fetchCourses = async () => {
    const res = await fetch("/api/courses?limit=100");
    const data = await res.json();
    setCourses(data.courses || []);
  };

  const fetchAssignments = async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (selectedCourseId !== "all") {
      params.set("courseId", selectedCourseId);
    }

    const res = await fetch(`/api/assignments?${params.toString()}`);
    const data = await res.json();
    setAssignments(data.assignments || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    fetchAssignments();
  }, [selectedCourseId]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      dueDate: "",
      courseId: "",
      maxGrade: 100,
    });
    setEditing(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setCreateOpen(true);
  };

  const openEditDialog = (assignment: Assignment) => {
    setEditing(assignment);
    setFormData({
      title: assignment.title,
      description: assignment.description || "",
      dueDate: new Date(assignment.dueDate).toISOString().slice(0, 16),
      courseId: assignment.course.id,
      maxGrade: assignment.maxGrade,
    });
    setCreateOpen(true);
  };

  const handleSaveAssignment = async () => {
    if (!formData.title || !formData.courseId || !formData.dueDate) {
      toast.error("Title, course, and due date are required");
      return;
    }

    const url = editing ? `/api/assignments/${editing.id}` : "/api/assignments";
    const method = editing ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formData,
        dueDate: new Date(formData.dueDate).toISOString(),
        maxGrade: Number(formData.maxGrade),
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      toast.error(data.error || "Failed to save assignment");
      return;
    }

    toast.success(editing ? "Assignment updated" : "Assignment created");
    setCreateOpen(false);
    resetForm();
    fetchAssignments();
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm("Delete this assignment?")) return;

    const res = await fetch(`/api/assignments/${assignmentId}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete assignment");
      return;
    }

    toast.success("Assignment deleted");
    fetchAssignments();
  };

  const handleOpenSubmission = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setSubmissionData({ content: "", fileUrl: "" });
    setSubmissionOpen(true);
  };

  const handleSubmitAssignment = async () => {
    if (!selectedAssignment) return;

    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assignmentId: selectedAssignment.id,
        content: submissionData.content,
        fileUrl: submissionData.fileUrl,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      toast.error(data.error || "Failed to submit assignment");
      return;
    }

    toast.success("Submission uploaded");
    setSubmissionOpen(false);
  };

  const sortedAssignments = useMemo(
    () => [...assignments].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate)),
    [assignments]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Assignments</h1>
          <p className="text-muted-foreground">
            {canManage ? "Create and track assignment progress" : "View and submit your assignments"}
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            New Assignment
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Assignment Feed</CardTitle>
              <CardDescription>Filter by course and due date</CardDescription>
            </div>
            <div className="w-full sm:w-72">
              <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="All courses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Courses</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : sortedAssignments.length === 0 ? (
            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              No assignments found.
            </div>
          ) : (
            <div className="space-y-3">
              {sortedAssignments.map((assignment) => {
                const isPastDue = +new Date(assignment.dueDate) < Date.now();

                return (
                  <div key={assignment.id} className="rounded-lg border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{assignment.title}</h3>
                          <Badge variant="outline">{assignment.course.code}</Badge>
                          <Badge variant={isPastDue ? "destructive" : "secondary"}>
                            <CalendarClock className="mr-1 h-3 w-3" />
                            Due {new Date(assignment.dueDate).toLocaleString()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{assignment.description || "No description"}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center">
                            <FileText className="mr-1 h-3 w-3" />
                            Max Grade: {assignment.maxGrade}
                          </span>
                          <span>{assignment._count.submissions} submissions</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {canManage ? (
                          <>
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(assignment)}>
                              Edit
                            </Button>
                            <Button variant="destructive" size="sm" onClick={() => handleDeleteAssignment(assignment.id)}>
                              <Trash2 className="mr-1 h-4 w-4" />
                              Delete
                            </Button>
                          </>
                        ) : (
                          <Button size="sm" onClick={() => handleOpenSubmission(assignment)}>
                            <UploadCloud className="mr-2 h-4 w-4" />
                            Submit
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Assignment" : "Create Assignment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                placeholder="Assignment title"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                placeholder="Write instructions for students"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select
                  value={formData.courseId}
                  onValueChange={(v) => setFormData((p) => ({ ...p, courseId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.code} - {course.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Max Grade</Label>
                <Input
                  type="number"
                  min={1}
                  value={formData.maxGrade}
                  onChange={(e) => setFormData((p) => ({ ...p, maxGrade: Number(e.target.value) || 100 }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input
                type="datetime-local"
                value={formData.dueDate}
                onChange={(e) => setFormData((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveAssignment}>{editing ? "Save" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={submissionOpen} onOpenChange={setSubmissionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit: {selectedAssignment?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Submission Notes</Label>
              <Textarea
                value={submissionData.content}
                onChange={(e) => setSubmissionData((p) => ({ ...p, content: e.target.value }))}
                placeholder="Explain your submission"
              />
            </div>
            <div className="space-y-2">
              <Label>File URL (UploadThing/S3/Public URL)</Label>
              <Input
                value={submissionData.fileUrl}
                onChange={(e) => setSubmissionData((p) => ({ ...p, fileUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmissionOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmitAssignment}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
