import { useState } from "react";
import { useGetAllStudents, GetAllStudentsRiskLevel } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getRiskLabel } from "@/lib/utils";
import { Link } from "wouter";
import { Search, TrendingDown, TrendingUp, Minus, Filter, Users } from "lucide-react";
import { format } from "date-fns";

export default function StudentsList() {
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  
  const riskLevelParam = riskFilter !== "all" ? (riskFilter as GetAllStudentsRiskLevel) : undefined;
  const { data: students, isLoading } = useGetAllStudents({ query: { enabled: true }, riskLevel: riskLevelParam });

  const filteredStudents = students?.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (s.firstName?.toLowerCase().includes(q) || s.lastName?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Student Directory</h1>
        <p className="text-muted-foreground mt-1">Monitor and manage your students' mental wellness.</p>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search students by name or email..." 
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Risk Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="red">High Risk</SelectItem>
                  <SelectItem value="orange">Elevated</SelectItem>
                  <SelectItem value="yellow">Moderate</SelectItem>
                  <SelectItem value="green">Low Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredStudents && filteredStudents.length > 0 ? (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Risk Level</TableHead>
                    <TableHead>Trend</TableHead>
                    <TableHead>Last Assessment</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={student.profileImageUrl || undefined} />
                            <AvatarFallback>{student.firstName?.charAt(0) || 'S'}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{student.firstName} {student.lastName}</p>
                            <p className="text-xs text-muted-foreground">{student.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{student.department || '-'}</TableCell>
                      <TableCell>
                        {student.latestRiskLevel ? (
                          <Badge variant={student.latestRiskLevel}>{getRiskLabel(student.latestRiskLevel)}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {student.trend === 'declining' && <span className="text-destructive flex items-center text-sm"><TrendingDown className="w-4 h-4 mr-1" /> Declining</span>}
                        {student.trend === 'improving' && <span className="text-risk-green flex items-center text-sm"><TrendingUp className="w-4 h-4 mr-1" /> Improving</span>}
                        {student.trend === 'stable' && <span className="text-muted-foreground flex items-center text-sm"><Minus className="w-4 h-4 mr-1" /> Stable</span>}
                        {!student.trend && <span className="text-muted-foreground text-sm">-</span>}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {student.lastAssessmentDate ? format(new Date(student.lastAssessmentDate), 'MMM d, yyyy') : 'Never'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/students/${student.id}`}>View Profile</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground border rounded-md border-dashed">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p className="text-base font-medium text-foreground">No students found</p>
              <p className="text-sm">Try adjusting your search or filters.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}