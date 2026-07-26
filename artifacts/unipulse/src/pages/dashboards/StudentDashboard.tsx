import { useGetStudentDashboardSummary, useGetWellnessTrend } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getRiskColorClass, getRiskLabel } from "@/lib/utils";
import { Link } from "wouter";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { ArrowRight, Calendar, MessageCircle, Activity, AlertCircle, Heart } from "lucide-react";
import { format } from "date-fns";

export default function StudentDashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetStudentDashboardSummary();
  const { data: trend, isLoading: isLoadingTrend } = useGetWellnessTrend({ query: { enabled: true } });

  if (isLoadingSummary || isLoadingTrend) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!summary) return null;

  const radarData = summary.lastBreakdown ? [
    { subject: 'Mood', A: summary.lastBreakdown.mood, fullMark: 100 },
    { subject: 'Stress', A: summary.lastBreakdown.stress, fullMark: 100 },
    { subject: 'Sleep', A: summary.lastBreakdown.sleep, fullMark: 100 },
    { subject: 'Social', A: summary.lastBreakdown.social, fullMark: 100 },
    { subject: 'Academic', A: summary.lastBreakdown.academic, fullMark: 100 },
  ] : [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Wellness</h1>
          <p className="text-muted-foreground mt-1">Here's your current mental health snapshot.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/messages">
              <MessageCircle className="h-4 w-4 mr-2" /> Chat
            </Link>
          </Button>
          <Button asChild>
            <Link href="/assessment">
              <Activity className="h-4 w-4 mr-2" /> New Assessment
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm text-muted-foreground">Current Risk Level</h3>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </div>
            {summary.currentRiskLevel ? (
              <div>
                <Badge variant={summary.currentRiskLevel} className="text-sm px-3 py-1">
                  {getRiskLabel(summary.currentRiskLevel)}
                </Badge>
                <p className="text-2xl font-bold mt-2">{summary.currentRiskScore}<span className="text-muted-foreground text-sm font-normal">/100</span></p>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">Take an assessment to see your score.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm text-muted-foreground">Assessment Streak</h3>
              <Heart className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-3xl font-bold">{summary.assessmentStreak} <span className="text-base font-normal text-muted-foreground">weeks</span></p>
            <p className="text-sm text-muted-foreground mt-1">Total taken: {summary.totalAssessments}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm text-muted-foreground">Next Assessment</h3>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </div>
            {summary.nextAssessmentDue ? (
              <>
                <p className="text-lg font-semibold">{format(new Date(summary.nextAssessmentDue), 'MMM d, yyyy')}</p>
                <Button variant="link" className="p-0 h-auto mt-2 text-primary" asChild>
                  <Link href="/assessment">Take it now <ArrowRight className="h-3 w-3 ml-1" /></Link>
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Not scheduled yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm text-muted-foreground">Pending Action</h3>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </div>
            {(summary.pendingAppointments ?? 0) > 0 ? (
              <p className="text-sm font-medium mb-1">{summary.pendingAppointments} Pending Appointment(s)</p>
            ) : null}
            {(summary.unreadMessages ?? 0) > 0 ? (
              <p className="text-sm font-medium mb-1">{summary.unreadMessages} Unread Message(s)</p>
            ) : null}
            {!summary.pendingAppointments && !summary.unreadMessages ? (
              <p className="text-sm text-muted-foreground">You're all caught up!</p>
            ) : (
              <div className="mt-2 flex gap-2">
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href="/appointments">View</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Wellness Trend</CardTitle>
            <CardDescription>Your score over the last few months.</CardDescription>
          </CardHeader>
          <CardContent>
            {trend && trend.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), 'MMM d')} 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                      dy={10}
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--card-foreground))' }}
                      labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: 'hsl(var(--background))', stroke: 'hsl(var(--primary))', strokeWidth: 2 }} 
                      activeDot={{ r: 6, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground bg-muted/20 rounded-xl border border-dashed">
                Not enough data yet. Complete more assessments!
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>From your latest assessment.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            {radarData.length > 0 ? (
              <div className="h-[250px] w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Score"
                      dataKey="A"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.3}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--card-foreground))' }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[250px] w-full flex items-center justify-center text-muted-foreground bg-muted/20 rounded-xl border border-dashed">
                No breakdown available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {summary.recentRecommendations && summary.recentRecommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
            <CardDescription>Personalized suggestions based on your recent activity.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {summary.recentRecommendations.map((rec, i) => (
                <li key={i} className="flex gap-3 text-sm bg-secondary/30 p-3 rounded-lg border border-secondary/50">
                  <div className="h-5 w-5 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-[10px]">
                    {i + 1}
                  </div>
                  <span className="pt-0.5 leading-tight">{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}