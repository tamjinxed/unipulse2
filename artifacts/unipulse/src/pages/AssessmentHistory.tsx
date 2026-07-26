import { useGetMyAssessments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getRiskLabel } from "@/lib/utils";
import { format } from "date-fns";
import { Activity, Calendar, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AssessmentHistory() {
  const { data: assessments, isLoading } = useGetMyAssessments();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Card>
          <CardContent className="p-6 space-y-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Assessment History</h1>
        <p className="text-muted-foreground mt-1">Review your past check-ins and track your progress.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {assessments && assessments.length > 0 ? (
            <div className="divide-y">
              {assessments.map((assessment) => (
                <div key={assessment.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <Activity className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg flex items-center gap-2">
                        Score: {assessment.riskScore}
                        <Badge variant={assessment.riskLevel} className="ml-2">
                          {getRiskLabel(assessment.riskLevel)}
                        </Badge>
                      </h3>
                      <div className="flex items-center text-sm text-muted-foreground mt-1">
                        <Calendar className="h-3.5 w-3.5 mr-1" />
                        {format(new Date(assessment.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                        <span className="mx-2">•</span>
                        <span className="capitalize">{assessment.type} Check-in</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Detailed view isn't fully implemented in routes, but we provide the button for realism */}
                  <Button variant="ghost" size="sm" className="w-full sm:w-auto" disabled>
                    Details <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p className="text-lg font-medium text-foreground">No assessments yet</p>
              <p className="mt-1">Complete your first wellness check-in to start tracking.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}