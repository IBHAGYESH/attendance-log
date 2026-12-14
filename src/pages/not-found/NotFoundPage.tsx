import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-5 flex size-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
        <Compass className="size-8" />
      </div>
      <p className="font-display text-6xl font-bold tracking-tight text-primary/80">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">This page took a break</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        We couldn't find the page you're looking for. Head back to your dashboard to keep tracking.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
      </Button>
    </div>
  );
}
