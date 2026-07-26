import { useGetStudentProfile, useAssignStudentMonitoring } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getRiskLabel } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { format } from "date-fns";
import { Mail, Calendar, Activity, AlertTriangle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function StudentDetail() {
  const [, params] = useRoute("/students/:id");
  const studentId = params?.id;
  const { toast } = useToast();

  const { data: student, isLoading } = useGetStudentProfile(studentId || "", { 
    query: { enabled: !!studentId } 
  });

  const assignMonitoring = useAssignStudentMonitoring();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-20 w-20 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold">Student not found</h2>
        <Button asChild className="mt-4" variant="outline">
          <Link href="/students">Back to Directory</Link>
        </Button>
      </div>
    );
  }

  const latestRisk = student.riskHistory[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Button asChild variant="ghost" className="-ml-4 text-muted-foreground">
        <Link href="/students">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Students
        </Link>
      </Button>

      <div className="flex flex-col md:flex-row gap-6 md:items-start">
        <Card className="flex-1">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20 border-2 border-primary/10">
                  <AvatarImage src={student.profileImageUrl || undefined} />
                  <AvatarFallback className="text-2xl">{student.firstName?.charAt(0) || 'S'}</AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-2xl font-bold">{student.firstName} {student.lastName}</h1>
                  <p className="text-muted-foreground">{student.email}</p>
                  <p className="text-sm mt-1">{student.department}</p>
                </div>
              </div>
              
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <Button className="w-full sm:w-auto" asChild>
                  <Link href={`/messages?student=${student.id}`}>
                    <Mail className="h-4 w-4 mr-2" /> Message
                  </Link>
                </Button>
                <Button variant="outline" className="w-full sm:w-auto" asChild>
                  <Link href={`/appointments?student=${student.id}&action=new`}>
                    <Calendar className="h-4 w-4 mr-2" /> Schedule
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:w-72 shrink-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground font-medium">Current Status</CardTitle>
          </CardHeader>
          <CardContent>
            {latestRisk ? (
              <div className="space-y-4">
                <div>
                  <Badge variant={latestRisk.level} className="text-sm px-3 py-1 mb-2">
                    {getRiskLabel(latestRisk.level)}
                  </Badge>
                  <p className="text-3xl font-bold">{latestRisk.score}<span className="text-base font-normal text-muted-foreground">/100</span></p>
                </div>
                {latestRisk.behaviorAlert && (
                  <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 p-2 rounded-md font-medium">
                    <AlertTriangle className="h-4 w-4" /> Active Behavior Alert
                  </div>
                )}
                <div className="text-xs text-muted-foreground pt-2 border-t">
                  Last assessed: {format(new Date(latestRisk.createdAt), 'MMM d, yyyy')}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No assessments completed.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Risk History</CardTitle>
            <CardDescription>Score trend over time.</CardDescription>
          </CardHeader>
          <CardContent>
            {student.riskHistory && student.riskHistory.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[...student.riskHistory].reverse()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="createdAt" 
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
                      labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy h:mm a')}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      name="Score"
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
                No historical data.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monitoring Plan</CardTitle>
            <CardDescription>Adjust assessment frequency.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-lg bg-secondary/30 border">
              <p className="text-sm font-medium mb-1">Current Frequency</p>
              <p className="text-lg capitalize font-semibold">{student.monitoringFrequency}</p>
            </div>
            
            <div className="pt-4 border-t space-y-3">
              <p className="text-sm font-medium">Update Frequency</p>
              <div className="grid grid-cols-3 gap-2">
                {['daily', 'weekly', 'monthly'].map(freq => (
                  <Button 
                    key={freq}
                    variant={student.monitoringFrequency === freq ? "default" : "outline"}
                    className="capitalize text-xs"
                    onClick={() => {
                      assignMonitoring.mutate({
                        studentId: student.id,
                        data: { frequency: freq as any }
                      }, {
                        onSuccess: () => {
                          toast({ title: "Monitoring updated", description: `Changed to ${freq}` });
                        }
                      });
                    }}
                    disabled={assignMonitoring.isPending || student.monitoringFrequency === freq}
                  >
                    {freq}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {latestRisk && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Subcategory Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Object.entries(latestRisk.breakdown).map(([cat, score]) => (
                <div key={cat} className="bg-muted/30 p-4 rounded-xl flex flex-col items-center justify-center border">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{cat}</p>
                  <p className="text-2xl font-bold">{score}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}