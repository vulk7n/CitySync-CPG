import { getTicketById } from "@/lib/database";
import { notFound } from "next/navigation";
import IssueDetails from "@/components/dashboard/public/issue-details";

export default async function IssueDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticket = await getTicketById(id);

  if (!ticket) {
    notFound();
  }

  return <IssueDetails ticket={ticket} />;
}
