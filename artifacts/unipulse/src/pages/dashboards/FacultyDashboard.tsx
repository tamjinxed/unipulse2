import { useGetCampusHeatmap, useGetMyProfile } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { getRiskLabel } from "@/lib/utils";
import { BookOpen } from "lucide-react";

export default function FacultyDashboard() {
  const { data: profile } = useGetMyProfile();
  const { data: heatmap, isLoading } = useGetCampusHeatmap();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[400px] rounded-xl" />
      </div>
    );
  }

  // Filter for faculty's department if available
  const myDeptHeatmap = profile?.department 
    ? heatmap?.filter(h => h.department === profile.department)
    : heatmap;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Faculty Overview</h1>
        <p className="text-muted-foreground mt-1">Aggregated wellness data for {profile?.department || 'your department'}.</p>
      </div>

      {myDeptHeatmap && myDeptHeatmap.length > 0 ? (
        <div className="grid gap-6">
          {myDeptHeatmap.map(dept => (
            <Card key={dept.department}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  {dept.department} Department
                </CardTitle>
                <CardDescription>Aggregated from {dept.studentCount} students. Individual data is kept confidential.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="text-center p-6 border rounded-xl bg-secondary/20">
                    <p className="text-sm font-medium text-muted-foreground mb-2">Overall Health</p>
                    <p className="text-4xl font-bold mb-2">{Math.round(dept.averageRiskScore)}</p>
                    <Badge variant={dept.riskLevel}>{getRiskLabel(dept.riskLevel)}</Badge>
                  </div>
                  
                  <div className="flex-1 w-full space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground border-b pb-2">Risk Distribution</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-risk-green/10 border border-risk-green/20 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-risk-green">{dept.greenCount || 0}</p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Low</p>
                      </div>
                      <div className="bg-risk-yellow/10 border border-risk-yellow/20 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-risk-yellow">{dept.yellowCount || 0}</p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Moderate</p>
                      </div>
                      <div className="bg-risk-orange/10 border border-risk-orange/20 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-risk-orange">{dept.orangeCount || 0}</p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Elevated</p>
                      </div>
                      <div className="bg-risk-red/10 border border-risk-red/20 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-risk-red">{dept.redCount || 0}</p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">High</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">No Data Available</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
              There is not enough assessment data from students in your department to generate an aggregated overview yet.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
