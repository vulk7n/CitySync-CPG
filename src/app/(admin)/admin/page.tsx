import {
  Activity,
  ArrowUpRight,
  ClipboardCheck,
  ClipboardList,
  AlertTriangle,
} from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { getAllTickets, Ticket } from "@/lib/database"
import { ReportsOverTimeChart } from "@/components/dashboard/admin/reports-over-time-chart"
import { ReportsByCategoryChart } from "@/components/dashboard/admin/reports-by-category-chart"
import { SeedMapDialog } from "@/components/dashboard/admin/seed-map-dialog"
import { DashboardStatus } from "@/components/admin/dashboard-status"

function getBadgeVariant(status: Ticket['status']): "info" | "warning" | "success" | "destructive" {
  switch (status) {
    case 'open':
      return 'info';
    case 'inprogress':
      return 'warning';
    case 'resolved':
      return 'success';
    case 'closed':
      return 'destructive';
    default:
      return 'info';
  }
}

export default async function AdminDashboardPage() {
  const tickets = await getAllTickets();
  const totalReports = tickets.length;
  const resolvedReports = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length;
  const openReports = tickets.filter(t => t.status === 'open').length;
  const inProgressReports = tickets.filter(t => t.status === 'inprogress').length;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Reports
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReports}</div>
            <p className="text-xs text-muted-foreground">
              +10.1% from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Resolved Reports
            </CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedReports}</div>
            <p className="text-xs text-muted-foreground">
              +15.2% from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Reports</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openReports}</div>
            <p className="text-xs text-muted-foreground">
              +5 since yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              In Progress
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressReports}</div>
            <p className="text-xs text-muted-foreground">
              +2 actively being worked on
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
            <CardHeader>
                <CardTitle>Reports Over Time</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
                <ReportsOverTimeChart />
            </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reports by Category</CardTitle>
            <CardDescription>
              Breakdown of all reports by category.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ReportsByCategoryChart />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center">
              <div className="grid gap-2">
                <CardTitle>Recent Reports</CardTitle>
                <CardDescription>
                  A list of the most recently submitted issues.
                </CardDescription>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <SeedMapDialog />
                <Button asChild size="sm" className="gap-1">
                  <Link href="/admin/tickets">
                    View All
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead className="hidden sm:table-cell">Category</TableHead>
                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="text-right">Priority</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.slice(0, 5).map((ticket) => (
                    <TableRow key={ticket.$id}>
                      <TableCell>
                        <div className="font-medium">{ticket.title}</div>
                        <div className="hidden text-sm text-muted-foreground md:inline">
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ticket.location.replace('~',''))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:text-primary"
                          >
                            {ticket.address || ticket.location}
                          </a>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell capitalize">{ticket.category}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge className="text-xs capitalize" variant={getBadgeVariant(ticket.status)}>
                          {ticket.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {new Date(ticket.$createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {ticket.priority} {ticket.priorityScore ? `(${ticket.priorityScore.toFixed(1)})` : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <DashboardStatus />
      </div>

    </div>
  )
}
