import { useState, useRef, useEffect } from "react";
import { 
  useGetConversations, 
  useGetConversationMessages, 
  useSendMessage, 
  useStartAnonymousChat,
  useGetMyProfile
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Send, Shield, Search, ArrowLeft, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Messages() {
  const { data: profile } = useGetMyProfile();
  const { data: conversations, isLoading: isLoadingConvos, refetch: refetchConvos } = useGetConversations({ query: { refetchInterval: 10000 } });
  
  const [activeConvoId, setActiveConvoId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { toast } = useToast();
  const startAnonMutation = useStartAnonymousChat();
  const sendMessageMutation = useSendMessage();

  const { data: messages, isLoading: isLoadingMessages, refetch: refetchMessages } = useGetConversationMessages(
    activeConvoId || 0,
    { query: { enabled: !!activeConvoId, refetchInterval: 5000 } }
  );

  const activeConvo = conversations?.find(c => c.id === activeConvoId);
  const isStudent = profile?.role === 'student';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !activeConvoId) return;

    sendMessageMutation.mutate({
      data: {
        conversationId: activeConvoId,
        content: message.trim()
      }
    }, {
      onSuccess: () => {
        setMessage("");
        refetchMessages();
        refetchConvos();
      }
    });
  };

  const handleStartAnonymous = () => {
    startAnonMutation.mutate(undefined, {
      onSuccess: (newConvo) => {
        // Assume API returns the new conversation or we just refetch
        refetchConvos();
        toast({ title: "Anonymous chat started", description: "A counselor will respond shortly." });
      }
    });
  };

  const filteredConvos = conversations?.filter(c => {
    if (!search) return true;
    const name = c.participantName?.toLowerCase() || '';
    return name.includes(search.toLowerCase());
  });

  return (
    <div className="h-[calc(100vh-8rem)] min-h-[500px] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">
      {/* Conversations List (Sidebar) */}
      <Card className={cn("flex flex-col md:w-80 shrink-0 overflow-hidden", activeConvoId ? "hidden md:flex" : "flex flex-1 md:flex-none")}>
        <div className="p-4 border-b">
          <h2 className="font-semibold text-lg mb-4">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search..." 
              className="pl-9 bg-muted/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isStudent && (
            <Button 
              variant="outline" 
              className="w-full mt-4 border-dashed"
              onClick={handleStartAnonymous}
              disabled={startAnonMutation.isPending}
            >
              <Shield className="h-4 w-4 mr-2" /> Start Anonymous Chat
            </Button>
          )}
        </div>
        
        <ScrollArea className="flex-1">
          {isLoadingConvos ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConvos && filteredConvos.length > 0 ? (
            <div className="divide-y">
              {filteredConvos.map((convo) => (
                <div 
                  key={convo.id}
                  onClick={() => setActiveConvoId(convo.id)}
                  className={cn(
                    "p-4 flex gap-3 cursor-pointer hover:bg-muted/50 transition-colors",
                    activeConvoId === convo.id && "bg-muted"
                  )}
                >
                  <div className="relative">
                    <Avatar className={cn("h-12 w-12 border", convo.isAnonymous && "border-dashed border-primary")}>
                      <AvatarFallback className={cn(convo.isAnonymous && "bg-primary/10 text-primary")}>
                        {convo.isAnonymous ? <Shield className="h-5 w-5" /> : convo.participantName?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    {(convo.unreadCount || 0) > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground border-2 border-background">
                        {convo.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <p className="font-medium text-sm truncate pr-2">
                        {convo.isAnonymous && !isStudent ? "Anonymous Student" : convo.participantName || "User"}
                      </p>
                      <p className="text-[10px] text-muted-foreground shrink-0">
                        {format(new Date(convo.lastMessageAt), 'MMM d')}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {convo.lastMessage || "No messages yet"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <p className="text-sm">No conversations found.</p>
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* Message Thread */}
      <Card className={cn("flex-1 flex flex-col overflow-hidden", !activeConvoId ? "hidden md:flex" : "flex")}>
        {activeConvoId && activeConvo ? (
          <>
            {/* Thread Header */}
            <div className="p-4 border-b flex items-center gap-3 bg-card z-10 shrink-0">
              <Button variant="ghost" size="icon" className="md:hidden -ml-2" onClick={() => setActiveConvoId(null)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Avatar className={cn("h-10 w-10 border", activeConvo.isAnonymous && "border-dashed border-primary")}>
                <AvatarFallback className={cn(activeConvo.isAnonymous && "bg-primary/10 text-primary")}>
                  {activeConvo.isAnonymous ? <Shield className="h-4 w-4" /> : activeConvo.participantName?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  {activeConvo.isAnonymous && !isStudent ? "Anonymous Student" : activeConvo.participantName || "User"}
                  {activeConvo.isAnonymous && <Badge variant="outline" className="text-[10px] h-4 px-1 py-0">Confidential</Badge>}
                </h3>
                <p className="text-xs text-muted-foreground capitalize">
                  {activeConvo.participantRole || "Counselor"}
                </p>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-muted/10" ref={scrollRef}>
              {isLoadingMessages ? (
                <div className="space-y-4">
                  <div className="flex justify-end"><Skeleton className="h-12 w-64 rounded-2xl rounded-tr-sm" /></div>
                  <div className="flex justify-start"><Skeleton className="h-16 w-48 rounded-2xl rounded-tl-sm" /></div>
                  <div className="flex justify-end"><Skeleton className="h-10 w-32 rounded-2xl rounded-tr-sm" /></div>
                </div>
              ) : messages && messages.length > 0 ? (
                <div className="space-y-4">
                  {messages.map((msg) => {
                    const isMe = msg.isFromMe;
                    return (
                      <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                        <div className={cn(
                          "max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-sm",
                          isMe 
                            ? "bg-primary text-primary-foreground rounded-tr-sm" 
                            : "bg-card border rounded-tl-sm text-foreground"
                        )}>
                          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          <div className={cn(
                            "text-[10px] mt-1 text-right",
                            isMe ? "text-primary-foreground/70" : "text-muted-foreground"
                          )}>
                            {format(new Date(msg.createdAt), 'h:mm a')}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                  <MessageCircle className="h-12 w-12 mb-4" />
                  <p>Send a message to start the conversation.</p>
                </div>
              )}
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-4 border-t bg-card shrink-0">
              <div className="flex gap-2">
                <Input 
                  placeholder="Type a message..." 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex-1 bg-muted/50 border-transparent focus-visible:bg-background"
                />
                <Button type="submit" size="icon" disabled={!message.trim() || sendMessageMutation.isPending}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <MessageCircle className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="font-medium text-foreground">Your Messages</p>
            <p className="text-sm mt-1">Select a conversation to start chatting.</p>
          </div>
        )}
      </Card>
    </div>
  );
}