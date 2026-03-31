import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GraduationCap, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">CampusMS</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/signin">
            <Button variant="ghost">Sign In</Button>
          </Link>
          <Link href="/auth/signup">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
          <GraduationCap className="h-10 w-10 text-primary" />
        </div>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">
          Campus Management{" "}
          <span className="text-primary">Made Simple</span>
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          A modern, real-time campus management system for administrators, teachers, and students.
          Manage courses, attendance, assignments, and more — all in one place.
        </p>
        <div className="flex gap-4">
          <Link href="/auth/signup">
            <Button size="lg" className="gap-2">
              Get Started <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/auth/signin">
            <Button size="lg" variant="outline">
              Sign In
            </Button>
          </Link>
        </div>

        <div className="mt-12 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            {
              title: "For Admins",
              description: "Manage students, teachers, courses, and view analytics",
            },
            {
              title: "For Teachers",
              description: "Mark attendance, upload assignments, and grade submissions",
            },
            {
              title: "For Students",
              description: "View timetable, submit assignments, and track grades",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-lg border bg-card p-6 text-left shadow-sm"
            >
              <h3 className="mb-2 font-semibold">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="flex h-16 items-center justify-center border-t text-sm text-muted-foreground">
        &copy; {new Date().getFullYear()} CampusMS. All rights reserved.
      </footer>
    </div>
  );
}
