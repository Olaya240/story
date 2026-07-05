import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fb] px-4">
      <Card className="max-w-md text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-gold">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Page not found</h1>
        <p className="mt-3 text-muted-foreground">The page you requested is not part of this workspace.</p>
        <Link to="/app"><Button className="mt-6">Return to dashboard</Button></Link>
      </Card>
    </main>
  );
}
