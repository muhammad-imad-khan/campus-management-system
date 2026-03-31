"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

interface Submission {
  id: string;
  grade: number | null;
  feedback?: string | null;
  submittedAt: string;
  gradedAt?: string | null;
  assignment: {
    id: string;
    title: string;
    maxGrade: number;
    course: {
      name: string;
      code: string;
    };
  };
}

export default function GradesPage() {
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  useEffect(() => {
    const fetchGrades = async () => {
      setLoading(true);
      const res = await fetch("/api/submissions");
      const data = await res.json();
      setSubmissions((data || []).filter((s: Submission) => s.grade !== null));
      setLoading(false);
    };

    fetchGrades();
  }, []);

  const average = useMemo(() => {
    if (submissions.length === 0) return 0;
    const totalPct = submissions.reduce((sum, sub) => {
      if (sub.grade === null) return sum;
      return sum + (sub.grade / sub.assignment.maxGrade) * 100;
    }, 0);
    return Math.round(totalPct / submissions.length);
  }, [submissions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Grades</h1>
        <p className="text-muted-foreground">Track graded submissions and performance</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performance Snapshot</CardTitle>
          <CardDescription>Average score across graded assignments</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-end justify-between">
            <p className="text-3xl font-bold">{average}%</p>
            <p className="text-sm text-muted-foreground">{submissions.length} graded items</p>
          </div>
          <Progress value={average} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gradebook</CardTitle>
          <CardDescription>Latest grades from your submitted work</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              No graded submissions yet.
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const pct = Math.round(((sub.grade || 0) / sub.assignment.maxGrade) * 100);
                const variant = pct >= 80 ? "success" : pct >= 60 ? "warning" : "destructive";

                return (
                  <div key={sub.id} className="rounded-lg border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-semibold">{sub.assignment.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {sub.assignment.course.code} - {sub.assignment.course.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Graded on {sub.gradedAt ? new Date(sub.gradedAt).toLocaleString() : "-"}
                        </p>
                        {sub.feedback && (
                          <p className="mt-2 text-sm text-muted-foreground">Feedback: {sub.feedback}</p>
                        )}
                      </div>
                      <Badge variant={variant as "success" | "warning" | "destructive"}>
                        {sub.grade}/{sub.assignment.maxGrade} ({pct}%)
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
