"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Save } from "lucide-react";

interface Assignment {
  id: string;
  title: string;
  course: { id: string; name: string; code: string };
}

interface Submission {
  id: string;
  content?: string | null;
  fileUrl?: string | null;
  grade?: number | null;
  feedback?: string | null;
  submittedAt: string;
  student: { id: string; name: string; email: string };
  assignment: {
    id: string;
    title: string;
    maxGrade: number;
    course: { id: string; name: string; code: string };
  };
}

export default function SubmissionsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<string>("all");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const [gradeOpen, setGradeOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradeData, setGradeData] = useState({ grade: "", feedback: "" });

  const fetchAssignments = async () => {
    const res = await fetch("/api/assignments?limit=100");
    const data = await res.json();
    setAssignments(data.assignments || []);
  };

  const fetchSubmissions = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedAssignment !== "all") params.set("assignmentId", selectedAssignment);

    const res = await fetch(`/api/submissions?${params.toString()}`);
    const data = await res.json();
    setSubmissions(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [selectedAssignment]);

  const openGradeDialog = (submission: Submission) => {
    setSelectedSubmission(submission);
    setGradeData({
      grade: submission.grade?.toString() || "",
      feedback: submission.feedback || "",
    });
    setGradeOpen(true);
  };

  const handleGradeSave = async () => {
    if (!selectedSubmission) return;

    const numeric = Number(gradeData.grade);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > selectedSubmission.assignment.maxGrade) {
      toast.error(`Grade must be between 0 and ${selectedSubmission.assignment.maxGrade}`);
      return;
    }

    const res = await fetch(`/api/submissions/${selectedSubmission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grade: numeric,
        feedback: gradeData.feedback,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      toast.error(data.error || "Failed to save grade");
      return;
    }

    toast.success("Grade saved");
    setGradeOpen(false);
    fetchSubmissions();
  };

  const stats = useMemo(() => {
    const graded = submissions.filter((s) => s.grade !== null).length;
    const pending = submissions.length - graded;
    return { graded, pending, total: submissions.length };
  }, [submissions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Submissions</h1>
        <p className="text-muted-foreground">Review student uploads and assign grades</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Graded</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{stats.graded}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Submission Queue</CardTitle>
              <CardDescription>Filter by assignment</CardDescription>
            </div>
            <div className="w-full sm:w-80">
              <Select value={selectedAssignment} onValueChange={setSelectedAssignment}>
                <SelectTrigger>
                  <SelectValue placeholder="All assignments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Assignments</SelectItem>
                  {assignments.map((assignment) => (
                    <SelectItem key={assignment.id} value={assignment.id}>
                      {assignment.course.code} - {assignment.title}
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
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              No submissions found.
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((submission) => (
                <div key={submission.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{submission.assignment.title}</h3>
                        <Badge variant="outline">{submission.assignment.course.code}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {submission.student.name} ({submission.student.email})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Submitted: {new Date(submission.submittedAt).toLocaleString()}
                      </p>
                      {submission.content && (
                        <p className="text-sm text-muted-foreground">{submission.content}</p>
                      )}
                      {submission.fileUrl && (
                        <a
                          href={submission.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center text-sm text-primary hover:underline"
                        >
                          Open attachment <ExternalLink className="ml-1 h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {submission.grade !== null && submission.grade !== undefined ? (
                        <Badge variant="success">
                          {submission.grade}/{submission.assignment.maxGrade}
                        </Badge>
                      ) : (
                        <Badge variant="warning">Pending</Badge>
                      )}
                      <Button size="sm" onClick={() => openGradeDialog(submission)}>
                        Grade
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={gradeOpen} onOpenChange={setGradeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grade Submission</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Grade</Label>
              <Input
                type="number"
                min={0}
                max={selectedSubmission?.assignment.maxGrade || 100}
                value={gradeData.grade}
                onChange={(e) => setGradeData((p) => ({ ...p, grade: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Feedback</Label>
              <Input
                value={gradeData.feedback}
                onChange={(e) => setGradeData((p) => ({ ...p, feedback: e.target.value }))}
                placeholder="Optional feedback"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGradeOpen(false)}>Cancel</Button>
            <Button onClick={handleGradeSave}>
              <Save className="mr-2 h-4 w-4" />
              Save Grade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
