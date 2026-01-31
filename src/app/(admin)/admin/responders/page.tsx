
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { responders } from "@/lib/data"
import { EditResponderDialog } from "@/components/dashboard/admin/edit-responder-dialog"

export default function ResponderListPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Responder Management</CardTitle>
        <CardDescription>
          View and manage responder details and assignments.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Position</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {responders.map((responder) => (
              <TableRow key={responder.id}>
                <TableCell className="font-medium flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/150?u=${responder.id}`} alt={responder.name} />
                    <AvatarFallback>{responder.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {responder.name}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{responder.department}</Badge>
                </TableCell>
                <TableCell>{responder.position}</TableCell>
                <TableCell>
                  <div className="text-sm">{responder.email}</div>
                  <div className="text-xs text-muted-foreground">{responder.phone}</div>
                </TableCell>
                <TableCell className="text-right">
                  <EditResponderDialog responder={responder} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
