import * as React from "react"
import { Link, useLocation } from "wouter"
import { useAuth } from "@workspace/replit-auth-web"
import { useGetMyProfile, useGetMyNotifications } from "@workspace/api-client-react"
import { 
  Activity, 
  Users, 
  Calendar, 
  MessageCircle, 
  Bell, 
  Settings, 
  LogOut,
  Menu,
  ShieldAlert,
  BarChart,
  User as UserIcon,
  X
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { data: profile } = useGetMyProfile({ query: { enabled: !!user } });
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const { data: notifications } = useGetMyNotifications({ 
    query: { enabled: !!user, refetchInterval: 30000 } 
  });
  
  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  const role = profile?.role || 'student';

  const navItems = React.useMemo(() => {
    const items = [
      { name: "Dashboard", href: "/dashboard", icon: Activity },
    ];

    if (role === "student") {
      items.push({ name: "My Assessments", href: "/assessment/history", icon: BarChart });
    }

    if (role === "psychologist" || role === "admin") {
      items.push({ name: "Students", href: "/students", icon: Users });
    }

    if (role === "admin") {
      items.push({ name: "System Admin", href: "/admin", icon: ShieldAlert });
    }

    items.push(
      { name: "Appointments", href: "/appointments", icon: Calendar },
      { name: "Messages", href: "/messages", icon: MessageCircle }
    );

    return items;
  }, [role]);

  // Close mobile menu when location changes
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b bg-card">
        <div className="flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg text-primary tracking-tight">UniPulse</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/notifications" className="relative p-2 text-muted-foreground hover:text-primary transition-colors">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)}>
            <Menu className="h-6 w-6" />
          </Button>
        </div>
      </header>

      {/* Sidebar (Desktop) & Mobile Drawer */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r flex flex-col transition-transform duration-300 ease-in-out md:static md:translate-x-0",
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Activity className="h-7 w-7 text-primary" />
            <span className="font-bold text-xl text-primary tracking-tight">UniPulse</span>
          </Link>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link key={item.name} href={item.href}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                location === item.href || location.startsWith(item.href + '/')
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}>
                <item.icon className={cn("h-5 w-5", location === item.href ? "text-primary-foreground" : "text-muted-foreground")} />
                {item.name}
              </div>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t space-y-1">
          <Link href="/notifications">
            <div className={cn(
              "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
              location === "/notifications"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
            )}>
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5" />
                Notifications
              </div>
              {unreadCount > 0 && (
                <span className={cn(
                  "flex h-5 items-center justify-center rounded-full px-2 text-xs font-semibold",
                  location === "/notifications" ? "bg-white/20 text-white" : "bg-primary text-primary-foreground"
                )}>
                  {unreadCount}
                </span>
              )}
            </div>
          </Link>
          
          <Link href="/profile">
            <div className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
              location === "/profile"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
            )}>
              <Settings className="h-5 w-5" />
              Settings
            </div>
          </Link>
        </div>

        <div className="p-4 border-t bg-accent/30">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border border-border">
              <AvatarImage src={profile?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {profile?.firstName?.charAt(0) || <UserIcon className="h-5 w-5" />}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {profile?.firstName} {profile?.lastName}
              </p>
              <p className="text-xs text-muted-foreground capitalize truncate">
                {role}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => logout()} title="Log out" className="text-muted-foreground hover:text-destructive">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
        )}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
