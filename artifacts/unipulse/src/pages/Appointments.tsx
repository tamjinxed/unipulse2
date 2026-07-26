import { useState } from "react";
import { 
  useGetMyAppointments, 
  useGetAllAppointments, 
  useRequestAppointment, 
  useUpdateAppointmentStatus,
  useGetMyProfile 
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Clock, Shield, User as UserIcon, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Appointments() {
  const { data: profile } = useGetMyProfile();
  const isStudent = profile?.role === 'student';
  
  const { data: myAppointments, isLoading: isLoadingMy } = useGetMyAppointments({ query: { enabled: isStudent } });
  const { data: allAppointments, isLoading: isLoadingAll } = useGetAllAppointments({}, { query: { enabled: !isStudent } });
  
  const requestMutation = useRequestAppointment();
  const updateMutation = useUpdateAppointmentStatus();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");

  const isLoading = isStudent ? isLoadingMy : isLoadingAll;
  const appointmentsList = isStudent ? myAppointments : allAppointments;

  const handleRequest = () => {
    if (!reason.trim()) {
      toast({ title: "Error", description: "Reason is required", variant: "destructive" });
      return;
    }

    const dateTime = preferredDate && preferredTime 
      ? new Date(`${preferredDate}T${preferredTime}`).toISOString()
      : undefined;

    requestMutation.mutate({
      data: {
        reason,
        isAnonymous,
        preferredDate: dateTime
      }
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setReason("");
        setIsAnonymous(false);
        setPreferredDate("");
        setPreferredTime("");
        toast({ title: "Appointment Requested", description: "A counselor will review your request." });
      }
    });
  };

  const handleStatusUpdate = (id: number, status: any) => {
    updateMutation.mutate({
      appointmentId: id,
      data: { status }
    }, {
      onSuccess: () => {
        toast({ title: "Status Updated", description: `Appointment marked as ${status}.` });
      }
    });
  };

  const pendingAppointments = appointmentsList?.filter(a => a.status === 'pending') || [];
  const upcomingAppointments = appointmentsList?.filter(a => a.status === 'confirmed') || [];
  const pastAppointments = appointmentsList?.filter(a => a.status === 'completed' || a.status === 'cancelled') || [];

  const AppointmentCard = ({ appt }: { appt: any }) => (
    <Card key={appt.id} className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="bg-muted/30 p-6 flex flex-col items-center justify-center border-b sm:border-b-0 sm:border-r w-full sm:w-48 shrink-0">
            {appt.scheduledAt ? (
              <>
                <p className="text-sm font-medium text-muted-foreground uppercase">{format(new Date(appt.scheduledAt), 'MMM')}</p>
                <p className="text-4xl font-bold">{format(new Date(appt.scheduledAt), 'd')}</p>
                <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
                  <Clock className="h-3 w-3" /> {format(new Date(appt.scheduledAt), 'h:mm a')}
                </div>
              </>
            ) : (
              <div className="text-center text-muted-foreground">
                <CalendarIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">Unscheduled</p>
              </div>
            )}
          </div>
          <div className="p-6 flex-1 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={appt.status as any}>{appt.status}</Badge>
                  {appt.isAnonymous && (
                    <Badge variant="outline" className="bg-secondary/50 text-secondary-foreground border-dashed">
                      <Shield className="h-3 w-3 mr-1" /> Anonymous Mode
                    </Badge>
                  )}
                </div>
                <h3 className="font-semibold text-lg">{appt.reason || 'Wellness Check-in'}</h3>
              </div>
              
              {!isStudent && appt.status === 'pending' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleStatusUpdate(appt.id, 'confirmed')}>Accept</Button>
                  <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(appt.id, 'cancelled')}>Decline</Button>
                </div>
              )}
              {!isStudent && appt.status === 'confirmed' && (
                <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(appt.id, 'completed')}>Mark Complete</Button>
              )}
            </div>

            {!isStudent && (
              <div className="mt-auto pt-4 border-t flex items-center gap-2 text-sm">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                {appt.isAnonymous ? (
                  <span className="italic text-muted-foreground">Anonymous Student</span>
                ) : (
                  <span className="font-medium">{appt.studentName || 'Student'} {appt.studentDepartment && `(${appt.studentDepartment})`}</span>
                )}
              </div>
            )}
            
            {appt.notes && (
              <div className="mt-4 p-3 bg-secondary/20 rounded-md text-sm">
                <p className="font-medium text-muted-foreground mb-1">Notes:</p>
                {appt.notes}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Appointments</h1>
          <p className="text-muted-foreground mt-1">Manage your counseling sessions.</p>
        </div>
        
        {isStudent && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> Request Appointment</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Request Counseling Session</DialogTitle>
                <DialogDescription>
                  Submit a request to meet with a campus psychologist.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="reason">Reason for visit</Label>
                  <Input 
                    id="reason" 
                    placeholder="e.g., Stress management, Sleep issues" 
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Preferred Date (Optional)</Label>
                    <Input 
                      id="date" 
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="time">Preferred Time (Optional)</Label>
                    <Input 
                      id="time" 
                      type="time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-4 border-t">
                  <Switch 
                    id="anonymous" 
                    checked={isAnonymous}
                    onCheckedChange={setIsAnonymous}
                  />
                  <Label htmlFor="anonymous" className="flex flex-col">
                    <span className="flex items-center gap-1 font-medium">
                      <Shield className="h-3.5 w-3.5" /> Anonymous Mode
                    </span>
                    <span className="text-xs text-muted-foreground font-normal">
                      Your identity will be protected from the counselor.
                    </span>
                  </Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleRequest} disabled={requestMutation.isPending}>
                  {requestMutation.isPending ? "Submitting..." : "Submit Request"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="upcoming">Upcoming ({upcomingAppointments.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingAppointments.length})</TabsTrigger>
          <TabsTrigger value="past">History</TabsTrigger>
        </TabsList>
        
        <TabsContent value="upcoming" className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : upcomingAppointments.length > 0 ? (
            upcomingAppointments.map(appt => <AppointmentCard key={appt.id} appt={appt} />)
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                <CalendarIcon className="h-12 w-12 mb-4 opacity-20" />
                <p className="text-lg font-medium text-foreground">No upcoming appointments</p>
                {isStudent && <p className="mt-1">Use the Request Appointment button to schedule one.</p>}
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="pending" className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : pendingAppointments.length > 0 ? (
            pendingAppointments.map(appt => <AppointmentCard key={appt.id} appt={appt} />)
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                <Clock className="h-12 w-12 mb-4 opacity-20" />
                <p className="text-lg font-medium text-foreground">No pending requests</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="past" className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : pastAppointments.length > 0 ? (
            pastAppointments.map(appt => <AppointmentCard key={appt.id} appt={appt} />)
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                <CalendarIcon className="h-12 w-12 mb-4 opacity-20" />
                <p className="text-lg font-medium text-foreground">No past appointments</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}