import { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  AlertCircle, 
  User, 
  MapPin, 
  Calendar, 
  DollarSign, 
  Clock, 
  RefreshCw,
  MessageSquare,
  Send,
  Image as ImageIcon,
  FileText,
  Gavel,
  CheckCircle,
  XCircle,
  Scale,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from 'lucide-react';
import { useAdminEscalationDetails, useAdminSendEscalationMessage, EscalationDetails } from '@/hooks/useAdminEscalationDetails';
import { useResolveEscalation } from '@/hooks/useEscalation';
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { ISSUE_TYPE_CONFIG, IssueType, inferIssueType } from '@/lib/issueTypes';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

interface EscalationDetailSheetProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EscalationDetailSheet = ({ taskId, open, onOpenChange }: EscalationDetailSheetProps) => {
  const { data: details, isLoading, refetch } = useAdminEscalationDetails(taskId || undefined);
  const sendMessage = useAdminSendEscalationMessage();
  const resolveEscalation = useResolveEscalation();
  
  const [messageText, setMessageText] = useState('');
  const [showDecisionPanel, setShowDecisionPanel] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'evidence' | 'messages'>('overview');
  const [decisionValues, setDecisionValues] = useState({
    discount: '',
    daysToDeliver: '3',
    daysToInspect: '3',
    explanation: '',
    outcome: 'approve' as 'approve' | 'deny',
  });

  const overviewScrollRef = useRef<HTMLDivElement>(null);
  const historyScrollRef = useRef<HTMLDivElement>(null);
  const evidenceScrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reset state when sheet opens/closes
  useEffect(() => {
    if (open) {
      setActiveTab('overview');
      setShowDecisionPanel(false);
      setDecisionValues({
        discount: '',
        daysToDeliver: '3',
        daysToInspect: '3',
        explanation: '',
        outcome: 'approve',
      });
      setMessageText('');
    }
  }, [open, taskId]);

  // Scroll to bottom when messages change (only while on the chat tab)
  useEffect(() => {
    if (activeTab !== 'messages') return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTab, details?.escalationMessages]);

  // When switching tabs, reset scroll so content always starts at the top
  useEffect(() => {
    if (!open) return;
    if (activeTab === 'messages') return;

    const el =
      activeTab === 'overview'
        ? overviewScrollRef.current
        : activeTab === 'history'
          ? historyScrollRef.current
          : activeTab === 'evidence'
            ? evidenceScrollRef.current
            : null;

    if (!el) return;

    requestAnimationFrame(() => {
      el.scrollTo({ top: 0 });
    });
  }, [activeTab, open]);

  const latestAmendment = details?.amendments?.[0];
  const issueType = latestAmendment ? inferIssueType(latestAmendment) : 'discount';
  const issueConfig = ISSUE_TYPE_CONFIG[issueType];

  // Real-time subscription for escalation messages
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['admin-escalation-details', taskId]],
    filter: latestAmendment ? `thread_id=eq.${latestAmendment.id}` : undefined,
    enabled: open && !!latestAmendment,
  });

  const handleSendMessage = async () => {
    if (!taskId || !messageText.trim() || !latestAmendment) return;
    await sendMessage.mutateAsync({ 
      amendmentId: latestAmendment.id, 
      taskId, 
      body: messageText.trim() 
    });
    setMessageText('');
  };

  const handleResolve = async () => {
    if (!latestAmendment || !details) return;

    const isApproved = decisionValues.outcome === 'approve';
    
    let decisionType: 'discount' | 'rework' | 'extend_inspection' | 'accept_as_is';
    let decision: string;
    let discount: number | undefined;
    let daysToDeliver: number | undefined;
    let daysToInspect: number | undefined;

    if (issueType === 'discount') {
      if (isApproved) {
        decisionType = 'discount';
        discount = Number(decisionValues.discount) || latestAmendment.proposed_refund || 0;
        decision = `Discount approved: R${discount.toFixed(2)} will be refunded to the client. ${decisionValues.explanation}`;
      } else {
        decisionType = 'accept_as_is';
        decision = `Discount request denied. The work is deemed acceptable. ${decisionValues.explanation}`;
      }
    } else if (issueType === 'rework') {
      if (isApproved) {
        decisionType = 'rework';
        daysToDeliver = Number(decisionValues.daysToDeliver) || 3;
        decision = `Rework approved: The tasker must complete corrections within ${daysToDeliver} days. ${decisionValues.explanation}`;
      } else {
        decisionType = 'accept_as_is';
        decision = `Rework request denied. The work is deemed acceptable. ${decisionValues.explanation}`;
      }
    } else {
      // extend_inspection
      if (isApproved) {
        decisionType = 'extend_inspection';
        daysToInspect = Number(decisionValues.daysToInspect) || 3;
        decision = `Extension approved: ${daysToInspect} additional days granted for review. ${decisionValues.explanation}`;
      } else {
        decisionType = 'accept_as_is';
        decision = `Extension request denied. Please complete your review now. ${decisionValues.explanation}`;
      }
    }

    await resolveEscalation.mutateAsync({
      amendmentId: latestAmendment.id,
      decision,
      decisionType,
      discount,
      daysToDeliver,
      daysToInspect,
    });

    onOpenChange(false);
  };

  const getInitials = (firstName: string | null, lastName: string | null) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';
  };

  if (!taskId) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-5xl p-0 flex flex-col overflow-hidden">
        <SheetHeader className="p-4 border-b shrink-0">
          <SheetTitle className="flex items-center gap-2">
            <Gavel className="w-5 h-5" />
            Escalation Review
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : details ? (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <TabsList className="mx-4 mt-4 shrink-0">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="history">Issue History</TabsTrigger>
              <TabsTrigger value="evidence">Evidence</TabsTrigger>
              <TabsTrigger value="messages">Resolution Chat ({details.escalationMessages.length})</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent ref={overviewScrollRef} value="overview" className="flex-1 min-h-0 overflow-auto p-4 space-y-4 m-0">
              {/* Issue Summary Card */}
              <Card className={cn("border-2", issueConfig.borderClass)}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <issueConfig.icon className={cn("w-5 h-5", issueConfig.colorClass)} />
                      <CardTitle className="text-base">{issueConfig.label}</CardTitle>
                    </div>
                    <Badge variant="destructive">Escalated</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-sm font-medium mb-1">Client's Request:</p>
                    {issueType === 'discount' && (
                      <p className="text-lg font-bold text-destructive">
                        R{latestAmendment?.proposed_refund?.toLocaleString() || '0'} refund
                      </p>
                    )}
                    {issueType === 'rework' && (
                      <p className="text-lg font-bold">
                        {latestAmendment?.proposed_days_to_deliver || 0} days to fix issues
                      </p>
                    )}
                    {issueType === 'extend_inspection' && (
                      <p className="text-lg font-bold">
                        {latestAmendment?.proposed_days_to_inspect || 0} extra review days
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Reason for escalation:</p>
                    <p className="text-sm mt-1">{latestAmendment?.escalated_reason || 'No reason provided'}</p>
                  </div>
                  {latestAmendment?.reason_details && (
                    <div>
                      <p className="text-sm text-muted-foreground">Original issue details:</p>
                      <p className="text-sm mt-1">{latestAmendment.reason_details}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Task Details */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Task Details</CardTitle>
                    <Link 
                      to={`/tasks/${details.task.id}`} 
                      target="_blank"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      View Task <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <h3 className="font-semibold">{details.task.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-3">{details.task.description}</p>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-muted-foreground" />
                      <span>Budget: <strong>R{details.task.budget?.toLocaleString()}</strong></span>
                    </div>
                    {details.bid && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        <span>Bid: <strong>R{details.bid.amount?.toLocaleString()}</strong></span>
                      </div>
                    )}
                    {details.escrow && (
                      <div className="flex items-center gap-2">
                        <Scale className="w-4 h-4 text-muted-foreground" />
                        <span>Escrow: <strong>R{details.escrow.amount?.toLocaleString()}</strong></span>
                      </div>
                    )}
                    {details.task.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span className="truncate">{details.task.location}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Parties Involved */}
              <div className="grid grid-cols-2 gap-4">
                {/* Client */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Client</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={details.client.avatar_url || undefined} />
                        <AvatarFallback>
                          {getInitials(details.client.first_name, details.client.last_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">
                          {details.client.first_name} {details.client.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          ⭐ {details.client.rating?.toFixed(1) || 'N/A'} ({details.client.total_reviews || 0} reviews)
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Tasker */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Tasker</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {details.tasker ? (
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={details.tasker.avatar_url || undefined} />
                          <AvatarFallback>
                            {getInitials(details.tasker.first_name, details.tasker.last_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {details.tasker.first_name} {details.tasker.last_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ⭐ {details.tasker.rating?.toFixed(1) || 'N/A'} ({details.tasker.total_reviews || 0} reviews)
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No tasker assigned</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Tasker Response */}
              {latestAmendment?.tasker_response && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Tasker's Response</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{latestAmendment.tasker_response}</p>
                    {latestAmendment.responded_at && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Responded: {format(new Date(latestAmendment.responded_at), 'MMM d, yyyy HH:mm')}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* History Tab */}
            <TabsContent ref={historyScrollRef} value="history" className="flex-1 min-h-0 overflow-auto p-4 m-0">
              <div className="space-y-4">
                {details.amendments.map((amendment, index) => {
                  const type = inferIssueType(amendment);
                  const config = ISSUE_TYPE_CONFIG[type];
                  
                  return (
                    <Card key={amendment.id} className={index === 0 ? 'border-primary' : ''}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <config.icon className={cn("w-4 h-4", config.colorClass)} />
                            <span className="text-sm font-medium">{config.shortLabel}</span>
                            {index === 0 && <Badge variant="outline" className="text-xs">Current</Badge>}
                          </div>
                          <Badge variant={amendment.status === 'escalated' ? 'destructive' : 'secondary'}>
                            {amendment.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm">
                        <p><strong>Reason:</strong> {amendment.reason_category}</p>
                        <p className="text-muted-foreground">{amendment.reason_details}</p>
                        
                        {type === 'discount' && amendment.proposed_refund && (
                          <p><strong>Requested refund:</strong> R{amendment.proposed_refund.toLocaleString()}</p>
                        )}
                        {type === 'rework' && amendment.proposed_days_to_deliver && (
                          <p><strong>Days requested:</strong> {amendment.proposed_days_to_deliver}</p>
                        )}
                        {type === 'extend_inspection' && amendment.proposed_days_to_inspect && (
                          <p><strong>Extension days:</strong> {amendment.proposed_days_to_inspect}</p>
                        )}
                        
                        {amendment.tasker_response && (
                          <div className="mt-2 p-2 rounded bg-muted/50">
                            <p className="text-xs text-muted-foreground mb-1">Tasker response:</p>
                            <p>{amendment.tasker_response}</p>
                          </div>
                        )}
                        
                        {amendment.marketplace_decision && (
                          <div className="mt-2 p-2 rounded bg-primary/10">
                            <p className="text-xs text-muted-foreground mb-1">Marketplace decision:</p>
                            <p>{amendment.marketplace_decision}</p>
                          </div>
                        )}
                        
                        <p className="text-xs text-muted-foreground">
                          Created: {format(new Date(amendment.created_at), 'MMM d, yyyy HH:mm')}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
                
                {details.amendments.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                    <p>No issue history found</p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Messages Tab - Dedicated Escalation Resolution Chat */}
            <TabsContent value="messages" className="flex-1 min-h-0 flex flex-col overflow-hidden m-0">
              <div className="px-4 pt-2 pb-2 border-b bg-muted/30">
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>Legend:</span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> Client
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500" /> Tasker
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-purple-500" /> Admin
                  </span>
                </div>
              </div>
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {details.escalationMessages.map((msg) => {
                    const isClient = msg.sender_id === details.client.user_id;
                    const isTasker = msg.sender_id === details.tasker?.user_id;
                    const isAdmin = !isClient && !isTasker;
                    
                    // Color coding based on role
                    const roleColors = isClient 
                      ? { border: 'border-l-blue-500', bg: 'bg-blue-50 dark:bg-blue-950/30', badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' }
                      : isTasker 
                      ? { border: 'border-l-green-500', bg: 'bg-green-50 dark:bg-green-950/30', badge: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' }
                      : { border: 'border-l-purple-500', bg: 'bg-purple-50 dark:bg-purple-950/30', badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' };
                    
                    const senderName = isAdmin 
                      ? 'Support Team' 
                      : `${msg.sender?.first_name || ''} ${msg.sender?.last_name || ''}`.trim() || 'Unknown';
                    
                    return (
                      <div key={msg.id} className={cn("flex gap-2 p-2 rounded-lg border-l-4", roleColors.border, roleColors.bg)}>
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={msg.sender?.avatar_url || undefined} />
                          <AvatarFallback className={cn("text-xs", isAdmin && "bg-purple-200 text-purple-700 dark:bg-purple-800 dark:text-purple-200")}>
                            {isAdmin ? 'ST' : getInitials(msg.sender?.first_name || null, msg.sender?.last_name || null)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-sm font-medium">{senderName}</span>
                            <Badge className={cn("text-xs py-0 border-0", roleColors.badge)}>
                              {isClient ? 'Client' : isTasker ? 'Tasker' : 'Admin'}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(msg.created_at), 'MMM d, HH:mm')}
                            </span>
                          </div>
                          <p className="text-sm">{msg.body}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="flex gap-1 mt-1 flex-wrap">
                              {msg.attachments.map((url, i) => (
                                <a 
                                  key={i} 
                                  href={url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline flex items-center gap-1"
                                >
                                  <ImageIcon className="w-3 h-3" />
                                  Attachment {i + 1}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
                
                {details.escalationMessages.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2" />
                    <p>No messages yet</p>
                    <p className="text-xs mt-1">Start the conversation to help resolve this escalation</p>
                  </div>
                )}
              </ScrollArea>
              
              {/* Message Input */}
              <div className="p-4 border-t shrink-0">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Send a message to both parties..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="min-h-[60px] resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                  />
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!messageText.trim() || sendMessage.isPending}
                    className="shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* Evidence Tab - Split into 3 sections */}
            <TabsContent ref={evidenceScrollRef} value="evidence" className="flex-1 min-h-0 overflow-auto p-4 m-0">
              <div className="space-y-4">
                {/* Section 1: Original Task Images */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-muted-foreground" />
                      <CardTitle className="text-sm">Original Task Images</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground">Photos provided by the client when posting the task</p>
                  </CardHeader>
                  <CardContent>
                    {details.task.attachments && details.task.attachments.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {details.task.attachments.map((url, i) => (
                          <a 
                            key={i} 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="aspect-square rounded-lg bg-muted flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity border"
                          >
                            <img src={url} alt={`Task image ${i + 1}`} className="object-cover w-full h-full" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No task images provided</p>
                    )}
                  </CardContent>
                </Card>

                {/* Section 2: Work Completed Evidence */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <CardTitle className="text-sm">Work Completed Evidence</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground">Photos submitted by the tasker as proof of completion</p>
                  </CardHeader>
                  <CardContent>
                    {details.task.completion_evidence && 
                     Array.isArray(details.task.completion_evidence) && 
                     details.task.completion_evidence.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {details.task.completion_evidence.map((item: any, i: number) => {
                          const url = typeof item === 'string' ? item : item.url;
                          return (
                            <a 
                              key={i} 
                              href={url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="aspect-square rounded-lg bg-muted flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity border border-green-200"
                            >
                              <img src={url} alt={`Completion evidence ${i + 1}`} className="object-cover w-full h-full" />
                            </a>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No completion evidence submitted</p>
                    )}
                  </CardContent>
                </Card>

                {/* Section 3: Issue Evidence */}
                <Card className="border-destructive/30">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-destructive" />
                      <CardTitle className="text-sm">Alleged Issue Evidence</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground">Photos submitted by the client showing the alleged problem</p>
                  </CardHeader>
                  <CardContent>
                    {latestAmendment?.attachments && 
                     Array.isArray(latestAmendment.attachments) && 
                     latestAmendment.attachments.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {latestAmendment.attachments.map((url: string, i: number) => (
                          <a 
                            key={i} 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="aspect-square rounded-lg bg-muted flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity border border-destructive/30"
                          >
                            <img src={url} alt={`Issue evidence ${i + 1}`} className="object-cover w-full h-full" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No issue evidence attached</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="p-4 text-center text-muted-foreground">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p>Failed to load escalation details</p>
          </div>
        )}

        {/* Decision Panel */}
        {details && (
          <div className="border-t shrink-0">
            <button
              onClick={() => setShowDecisionPanel(!showDecisionPanel)}
              className="w-full p-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5" />
                <span className="font-medium">Make Decision</span>
              </div>
              {showDecisionPanel ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
            </button>

            {showDecisionPanel && (
              <div className="p-4 pt-0 space-y-4">
                <Separator />
                
                {/* Outcome Selection */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={decisionValues.outcome === 'approve' ? 'default' : 'outline'}
                    onClick={() => setDecisionValues(prev => ({ ...prev, outcome: 'approve' }))}
                    className="h-auto py-3 flex-col gap-1"
                  >
                    <CheckCircle className="w-5 h-5" />
                    <span className="text-sm">
                      {issueType === 'discount' && 'Approve Discount'}
                      {issueType === 'rework' && 'Approve Rework'}
                      {issueType === 'extend_inspection' && 'Approve Extension'}
                    </span>
                  </Button>
                  <Button
                    variant={decisionValues.outcome === 'deny' ? 'destructive' : 'outline'}
                    onClick={() => setDecisionValues(prev => ({ ...prev, outcome: 'deny' }))}
                    className="h-auto py-3 flex-col gap-1"
                  >
                    <XCircle className="w-5 h-5" />
                    <span className="text-sm">Deny & Accept Work</span>
                  </Button>
                </div>

                {/* Type-specific inputs (only show if approving) */}
                {decisionValues.outcome === 'approve' && (
                  <>
                    {issueType === 'discount' && (
                      <div className="space-y-2">
                        <Label>Fair Discount Amount (R)</Label>
                        <Input
                          type="number"
                          placeholder={`Client requested: R${latestAmendment?.proposed_refund || 0}`}
                          value={decisionValues.discount}
                          onChange={(e) => setDecisionValues(prev => ({ ...prev, discount: e.target.value }))}
                        />
                        <p className="text-xs text-muted-foreground">
                          Task budget: R{details.task.budget?.toLocaleString()} • Escrow: R{details.escrow?.amount?.toLocaleString() || 'N/A'}
                        </p>
                      </div>
                    )}

                    {issueType === 'rework' && (
                      <div className="space-y-2">
                        <Label>Days to Complete Rework</Label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 5, 7].map(days => (
                            <Button
                              key={days}
                              variant={decisionValues.daysToDeliver === String(days) ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDecisionValues(prev => ({ ...prev, daysToDeliver: String(days) }))}
                            >
                              {days}d
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    {issueType === 'extend_inspection' && (
                      <div className="space-y-2">
                        <Label>Additional Review Days</Label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 5, 7].map(days => (
                            <Button
                              key={days}
                              variant={decisionValues.daysToInspect === String(days) ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDecisionValues(prev => ({ ...prev, daysToInspect: String(days) }))}
                            >
                              {days}d
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Decision Explanation */}
                <div className="space-y-2">
                  <Label>Explanation (sent to both parties)</Label>
                  <Textarea
                    placeholder="Explain your decision..."
                    value={decisionValues.explanation}
                    onChange={(e) => setDecisionValues(prev => ({ ...prev, explanation: e.target.value }))}
                    rows={2}
                  />
                </div>

                {/* Submit */}
                <Button 
                  onClick={handleResolve}
                  disabled={resolveEscalation.isPending}
                  className="w-full"
                  variant={decisionValues.outcome === 'deny' ? 'destructive' : 'default'}
                >
                  {resolveEscalation.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Resolving...
                    </>
                  ) : (
                    <>
                      <Gavel className="w-4 h-4 mr-2" />
                      {decisionValues.outcome === 'approve' 
                        ? `Approve ${issueConfig.shortLabel}` 
                        : 'Deny & Accept Work'}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
