import { getTicketById, TicketWithUpdates } from "@/lib/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { notFound } from "next/navigation";
import {
  Clock,
  FileText,
  MapPin,
  Tag,
  User,
  AlertCircle,
  MessageSquare,
  CheckCircle,
} from "lucide-react";
import AssignEmployeeForm from "@/components/dashboard/admin/assign-employee-form";
import UpdateTicketForm from "@/components/dashboard/admin/update-ticket-form";
import { TicketTime } from "@/components/dashboard/public/ticket-time";
import { DeleteUpdateButton } from "@/components/dashboard/admin/delete-update-button";

function getBadgeVariant(status: TicketWithUpdates["status"]): "info" | "warning" | "success" | "destructive" {
  switch (status) {
    case "open":
      return "info";
    case "inprogress":
      return "warning";
    case "resolved":
      return "success";
    case "closed":
      return "destructive";
    default:
      return "info";
  }
}

export default async function AdminTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await getTicketById(id);

  if (!ticket) {
    notFound();
  }
  
  // Safely parse updates
  const updates = Array.isArray(ticket.updates) ? ticket.updates.map(u => {
    try {
      // Updates might be strings or already objects, handle both
      return typeof u === 'string' ? JSON.parse(u) : u;
    } catch (e) {
      console.error("Failed to parse ticket update:", e);
      return {text: "Error parsing update", timestamp: new Date().toISOString(), updatedBy: "System"};
    }
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()) : [];


  return (
    <div className="grid lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
      <div className="lg:col-span-2 space-y-8">
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <CardTitle className="text-2xl font-bold">{ticket.title}</CardTitle>
                <CardDescription className="mt-2">
                  Ticket ID: {ticket.$id}
                </CardDescription>
              </div>
              <Badge variant={getBadgeVariant(ticket.status)} className="text-sm self-start sm:self-center capitalize">
                {ticket.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-foreground leading-relaxed">
              {ticket.description}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" /> Status History & Updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative border-l border-border ml-2">
              {updates.map((update, index) => (
                <li key={index} className="mb-6 ml-6 group">
                  <span className="absolute flex items-center justify-center w-6 h-6 bg-primary/20 rounded-full -left-3 ring-8 ring-background">
                    <MessageSquare className="w-3 h-3 text-primary" />
                  </span>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h3 className="text-md font-semibold text-foreground">
                        {update.text}
                      </h3>
                      <p className="text-sm font-normal text-muted-foreground mt-1">
                        Updated by {update.updatedBy} on <TicketTime timestamp={update.timestamp} />
                      </p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                      <DeleteUpdateButton 
                        ticketId={ticket.$id}
                        updateIndex={index}
                        updateText={update.text}
                      />
                    </div>
                  </div>
                </li>
              ))}
               <li className="mb-6 ml-6">
                 <span className="absolute flex items-center justify-center w-6 h-6 bg-muted rounded-full -left-3 ring-8 ring-background">
                    <CheckCircle className="w-3 h-3 text-muted-foreground" />
                </span>
                <h3 className="text-md font-semibold text-foreground">
                  Issue Reported
                </h3>
                <p className="text-sm font-normal text-muted-foreground mt-1">
                  By user {ticket.reportedBy.substring(0,8)}... on <TicketTime timestamp={ticket.$createdAt} />
                </p>
              </li>
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Ticket Details
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Location:</strong>{' '}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ticket.location.replace('~',''))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-primary"
                >
                  {ticket.address || ticket.location}
                </a>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Category:</strong> {ticket.category}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Priority:</strong> {ticket.priority} {ticket.priorityScore ? `(${ticket.priorityScore.toFixed(1)})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span>
                <strong>Reported By:</strong> {ticket.reportedBy}
              </span>
            </div>
          </CardContent>
        </Card>

        <UpdateTicketForm ticket={ticket} />
        {/* <AssignEmployeeForm ticket={ticket} /> */}
      </div>
    </div>
  );
}
