"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Wand2, UserCheck } from "lucide-react";
import {
  analyzeTrendsAndAssignTicket,
  AnalyzeTrendsAndAssignTicketOutput,
} from "@/ai/flows/admin-analytics-dashboard";
import type { Ticket } from "@/lib/database";

export default function AssignEmployeeForm({ ticket }: { ticket: Ticket }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeTrendsAndAssignTicketOutput | null>(null);

  const handleAnalysis = async () => {
    setLoading(true);
    setResult(null);
    try {
      const output = await analyzeTrendsAndAssignTicket({
        issueDescription: ticket.description,
        issueCategory: ticket.category,
        location: ticket.location,
        priority: ticket.priority,
      });
      setResult(output);
    } catch (error) {
      console.error("AI analysis failed:", error);
      // You could show a toast notification here
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary"/>
            AI-Powered Assignment
        </CardTitle>
        <CardDescription>
          Let AI analyze the issue and suggest the best employee for the job.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!result && (
          <Button onClick={handleAnalysis} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              "Suggest Employee"
            )}
          </Button>
        )}
        
        {result && (
            <div className="space-y-4 text-sm">
                <div className="p-4 bg-primary/10 rounded-lg">
                    <h4 className="font-semibold flex items-center gap-2"><UserCheck className="w-4 h-4" /> Recommended Assignment:</h4>
                    <p className="text-lg font-bold text-primary">{result.employeeAssignment}</p>
                </div>

                <div>
                    <h4 className="font-semibold">Rationale:</h4>
                    <p className="text-muted-foreground">{result.rationale}</p>
                </div>

                 <div>
                    <h4 className="font-semibold">Trend Analysis:</h4>
                    <p className="text-muted-foreground">{result.trendAnalysis}</p>
                </div>
                <Button onClick={handleAnalysis} variant="secondary" size="sm" className="w-full">
                    Re-run Analysis
                </Button>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
