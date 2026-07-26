import { useState } from "react";
import { useGetAllStudents, useUpdateUserRole } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ShieldAlert, Users, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AdminArea() {
  const { toast } = useToast();
  // Using useGetAllStudents as a proxy for all users since there isn't a generic useGetAllUsers
  // In a real app, there would be a dedicated admin users endpoint
  const { data: users, isLoading, refetch } = useGetAllStudents({ query: { enabled: true } });
  const updateRoleMutation = useUpdateUserRole();
  
  const [search, setSearch] = useState("");

  const handleRoleChange = (userId: string, newRole: any) => {
    updateRoleMutation.mutate({
      userId,
      data: { role: newRole }
    }, {
      onSuccess: () => {
        toast({ title: "Role Updated", description: "User permissions have been updated." });
        refetch();
      }
    });
  };

  const filteredUsers = users?.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (u.firstName?.toLowerCase().includes(q) || u.lastName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground">User Management</h1>
        <p className="text-muted-foreground mt-1">Manage platform access and roles.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-primary" /> Access Control</CardTitle>
          <CardDescription>Assign roles to control what users can see and do.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative mb-6 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search users..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredUsers && filteredUsers.length > 0 ? (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Current Role</TableHead>
                    <TableHead className="w-[180px]">Change Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.firstName} {user.lastName}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                      <TableCell>{user.department || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{user.role || 'student'}</Badge>
                      </TableCell>
                      <TableCell>
                        <Select 
                          defaultValue={user.role || 'student'} 
                          onValueChange={(val) => handleRoleChange(user.id, val)}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="faculty">Faculty</SelectItem>
                            <SelectItem value="psychologist">Psychologist</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground border rounded-md border-dashed">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p className="text-base font-medium text-foreground">No users found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}