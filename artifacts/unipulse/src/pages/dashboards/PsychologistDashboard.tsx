import { useGetPsychologistDashboardSummary, useGetHighRiskStudents } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getRiskLabel } from "@/lib/utils";
import { Link } from "wouter";
import { Users, AlertTriangle, Calendar, MessageCircle, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function PsychologistDashboard() {
  const { data: summary, isLoading } = useGetPsychologistDashboardSummary();
  const { data: highRisk } = useGetHighRiskStudents({ query: { enabled: true } });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Caseload Overview</h1>
          <p className="text-muted-foreground mt-1">Summary of students under your care.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/appointments">
              <Calendar className="h-4 w-4 mr-2" /> Appointments
            </Link>
          </Button>
          <Button asChild>
            <Link href="/students">
              <Users className="h-4 w-4 mr-2" /> View All Students
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="col-span-2 lg:col-span-1 border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <h3 className="font-medium text-sm text-primary mb-2">Total Students</h3>
            <p className="text-3xl font-bold text-primary">{summary.totalStudents}</p>
          </CardContent>
        </Card>
        
        <Card className="border-risk-red/20 bg-risk-red/5">
          <CardContent className="pt-6">
            <h3 className="font-medium text-sm text-risk-red mb-2">High Risk</h3>
            <p className="text-3xl font-bold text-risk-red">{summary.redRiskCount}</p>
          </CardContent>
        </Card>
        
        <Card className="border-risk-orange/20 bg-risk-orange/5">
          <CardContent className="pt-6">
            <h3 className="font-medium text-sm text-risk-orange mb-2">Elevated</h3>
            <p className="text-3xl font-bold text-risk-orange">{summary.orangeRiskCount}</p>
          </CardContent>
        </Card>
        
        <Card className="border-risk-yellow/20 bg-risk-yellow/5">
          <CardContent className="pt-6">
            <h3 className="font-medium text-sm text-risk-yellow mb-2">Moderate</h3>
            <p className="text-3xl font-bold text-risk-yellow">{summary.yellowRiskCount}</p>
          </CardContent>
        </Card>

        <Card className="border-risk-green/20 bg-risk-green/5">
          <CardContent className="pt-6">
            <h3 className="font-medium text-sm text-risk-green mb-2">Low Risk</h3>
            <p className="text-3xl font-bold text-risk-green">{summary.greenRiskCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recently Flagged</CardTitle>
              <CardDescription>Students with declining trends or behavior alerts.</CardDescription>
            </div>
            {summary.behaviorAlerts > 0 && (
              <Badge variant="destructive" className="animate-pulse">
                <AlertTriangle className="w-3 h-3 mr-1" /> {summary.behaviorAlerts} Active Alerts
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            {summary.recentlyFlagged && summary.recentlyFlagged.length > 0 ? (
              <div className="space-y-4">
                {summary.recentlyFlagged.map((student) => (
                  <div key={student.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={student.profileImageUrl || undefined} />
                        <AvatarFallback>{student.firstName?.charAt(0) || 'S'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <Link href={`/students/${student.id}`} className="font-medium hover:underline">
                          {student.firstName} {student.lastName}
                        </Link>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={student.latestRiskLevel} className="text-[10px] px-1.5 py-0">
                            {getRiskLabel(student.latestRiskLevel)}
                          </Badge>
                          {student.trend === 'declining' && <span className="text-xs text-destructive flex items-center"><TrendingDown className="w-3 h-3 mr-0.5" /> Declining</span>}
                          {student.trend === 'improving' && <span className="text-xs text-risk-green flex items-center"><TrendingUp className="w-3 h-3 mr-0.5" /> Improving</span>}
                          {student.trend === 'stable' && <span className="text-xs text-muted-foreground flex items-center"><Minus className="w-3 h-3 mr-0.5" /> Stable</span>}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/students/${student.id}`}>View Profile</Link>
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground border rounded-lg border-dashed">
                No students recently flagged.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Action Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Pending Appointments</p>
                    <p className="text-xs text-muted-foreground">{summary.pendingAppointments} requests need review</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/appointments">Review</Link>
                </Button>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Unread Messages</p>
                    <p className="text-xs text-muted-foreground">{summary.unreadMessages || 0} messages</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/messages">Reply</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
