import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { 
  AlertCircle, 
  MapPin, 
  DollarSign, 
  RefreshCw,
  MessageSquare,
  Send,
  Image as ImageIcon,
  Gavel,
  CheckCircle,
  XCircle,
  Scale,
  Eye,
  ArrowLeft,
  Calendar,
  FileText,
  Clock as ClockIcon
} from 'lucide-react';
import { useAdminEscalationDetails, useAdminSendEscalationMessage } from '@/hooks/useAdminEscalationDetails';
import { useResolveEscalation } from '@/hooks/useEscalation';
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { ISSUE_TYPE_CONFIG, inferIssueType } from '@/lib/issueTypes';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

const EscalationReview = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const { data: details, isLoading } = useAdminEscalationDetails(taskId);
  const sendMessage = useAdminSendEscalationMessage();
  const resolveEscalation = useResolveEscalation();
  
  const [messageText, setMessageText] = useState('');
  const [showDecisionPanel, setShowDecisionPanel] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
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

  // Scroll to bottom when messages change (only while on the chat tab)
  useEffect(() => {
    if (activeTab !== 'messages') return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTab, details?.escalationMessages]);

  // When switching tabs, reset scroll so content always starts at the top
  useEffect(() => {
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
  }, [activeTab]);

  // Find the escalated amendment (or fallback to first)
  const escalatedAmendment = details?.amendments?.find(a => a.status === 'escalated');
  const resolvedAmendment = details?.amendments?.find(a => a.status === 'resolved' && a.marketplace_decided_at);
  const latestAmendment = escalatedAmendment || resolvedAmendment || details?.amendments?.[0];
  const issueType = latestAmendment ? inferIssueType(latestAmendment) : 'discount';
  const issueConfig = ISSUE_TYPE_CONFIG[issueType];
  
  // Check if this escalation has already been resolved
  const isResolved = !!(latestAmendment?.status === 'resolved' && latestAmendment?.marketplace_decided_at);

  // Default discount value to the client's requested refund when data loads
  useEffect(() => {
    if (latestAmendment?.proposed_refund && !decisionValues.discount) {
      setDecisionValues(prev => ({
        ...prev,
        discount: String(latestAmendment.proposed_refund),
      }));
    }
  }, [latestAmendment?.proposed_refund]);

  // Real-time subscription for escalation messages
  useRealtimeSubscription({
    table: 'messages',
    queryKeys: [['admin-escalation-details', taskId]],
    filter: latestAmendment ? `thread_id=eq.${latestAmendment.id}` : undefined,
    enabled: !!latestAmendment,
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
        const discountValue = Number(decisionValues.discount);
        const maxDiscount = details.escrow?.amount || details.task.budget;
        
        // Validate discount amount
        if (!discountValue || discountValue <= 0) {
          toast.error('Please enter a valid discount amount');
          return;
        }
        if (discountValue > maxDiscount) {
          toast.error('Discount cannot exceed escrow amount');
          return;
        }
        
        discount = discountValue;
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

    navigate('/admin/tasks/escalations');
  };

  const getInitials = (firstName: string | null, lastName: string | null) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/tasks/escalations')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!details) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/admin/tasks/escalations')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Escalations
        </Button>
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">Escalation not found</h3>
          <p className="text-muted-foreground">
            This escalation may have been resolved or doesn't exist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/tasks/escalations')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Gavel className="w-5 h-5" />
              <h1 className="text-xl font-bold">Escalation Review</h1>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-h-0 flex flex-col pt-4">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 min-h-0 flex flex-col">
            <TabsList className="shrink-0 w-fit">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="history">Issue History</TabsTrigger>
              <TabsTrigger value="evidence">Evidence</TabsTrigger>
              <TabsTrigger value="messages">Resolution Chat ({details.escalationMessages.length})</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent ref={overviewScrollRef} value="overview" className="flex-1 min-h-0 overflow-auto py-4 space-y-4 m-0 data-[state=inactive]:hidden">
              {/* Issue Summary Card */}
              <Card className={cn("border-2", issueConfig.borderClass)}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <issueConfig.icon className={cn("w-5 h-5", issueConfig.colorClass)} />
                      <CardTitle className="text-base">{issueConfig.label}</CardTitle>
                    </div>
                    {isResolved ? (
                      <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                        {latestAmendment?.marketplace_decision?.includes('approved') ? 'Approved' : 
                         latestAmendment?.marketplace_decision?.includes('denied') ? 'Denied' : 'Resolved'}
                      </Badge>
                    ) : (
                      <Badge variant="destructive">Escalated</Badge>
                    )}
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
                    <button 
                      onClick={() => setShowTaskDialog(true)}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      View Full Task
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <h3 className="font-semibold">{details.task.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-3">{details.task.description}</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <TabsContent ref={historyScrollRef} value="history" className="flex-1 min-h-0 overflow-auto py-4 m-0 data-[state=inactive]:hidden">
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
                          <p><strong>Requested time:</strong> {amendment.proposed_days_to_deliver} days</p>
                        )}
                        {type === 'extend_inspection' && amendment.proposed_days_to_inspect && (
                          <p><strong>Requested extension:</strong> {amendment.proposed_days_to_inspect} days</p>
                        )}

                        {amendment.tasker_response && (
                          <div className="mt-2 p-2 rounded bg-muted/50">
                            <p className="text-xs text-muted-foreground mb-1">Tasker's response:</p>
                            <p className="text-sm">{amendment.tasker_response}</p>
                          </div>
                        )}

                        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                          <span>Created: {format(new Date(amendment.created_at), 'MMM d, yyyy HH:mm')}</span>
                          {amendment.escalated_at && (
                            <span>Escalated: {format(new Date(amendment.escalated_at), 'MMM d, yyyy HH:mm')}</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value="messages" className="flex-1 min-h-0 flex flex-col m-0 data-[state=inactive]:hidden">
              {/* Color coding legend */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground p-2 rounded-lg bg-muted/50 mb-2 mx-1">
                <span>Participants:</span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> Client
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500" /> Tasker
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500" /> Support
                </span>
              </div>

              <ScrollArea className="flex-1 min-h-0 py-2">
                <div className="space-y-3 px-1">
                  {details.escalationMessages.map((msg) => {
                    const isAdmin = msg.sender_id !== details.client.user_id && 
                                    msg.sender_id !== details.tasker?.user_id;
                    const isClient = msg.sender_id === details.client.user_id;
                    const isTasker = msg.sender_id === details.tasker?.user_id;
                    const senderProfile = isClient ? details.client : (isTasker ? details.tasker : null);
                    
                    // Admin messages on right, client/tasker on left
                    const isOwnSide = isAdmin;
                    
                    // Get bubble classes based on role
                    const getBubbleClasses = () => {
                      const roundedCorner = isOwnSide ? "rounded-tr-sm" : "rounded-tl-sm";
                      if (isClient) {
                        return `bg-blue-500 text-white ${roundedCorner}`;
                      }
                      if (isTasker) {
                        return `bg-green-500 text-white ${roundedCorner}`;
                      }
                      // Admin/Support - purple
                      return `bg-purple-500 text-white ${roundedCorner}`;
                    };

                    // Get role badge classes
                    const getRoleBadgeClasses = () => {
                      if (isClient) return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200';
                      if (isTasker) return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200';
                      return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200';
                    };

                    const senderName = isAdmin 
                      ? "Support Team" 
                      : `${senderProfile?.first_name || ''} ${senderProfile?.last_name || ''}`.trim() || 'Unknown';
                    
                    return (
                      <div 
                        key={msg.id} 
                        className={cn(
                          "flex gap-2",
                          isOwnSide ? "flex-row-reverse" : "flex-row"
                        )}
                      >
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={senderProfile?.avatar_url || undefined} />
                          <AvatarFallback className={cn(
                            "text-xs",
                            isClient && "bg-blue-100 text-blue-700",
                            isTasker && "bg-green-100 text-green-700",
                            isAdmin && "bg-purple-100 text-purple-700"
                          )}>
                            {isAdmin ? 'ST' : getInitials(senderProfile?.first_name || null, senderProfile?.last_name || null)}
                          </AvatarFallback>
                        </Avatar>

                        <div className={`max-w-[75%] min-w-0 ${isOwnSide ? "flex flex-col items-end" : ""}`}>
                          <div className={`flex items-baseline gap-1.5 mb-0.5 ${isOwnSide ? "flex-row-reverse" : ""}`}>
                            <span className="text-xs font-medium text-foreground">
                              {senderName}
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getRoleBadgeClasses()}`}>
                              {isClient ? 'Client' : isTasker ? 'Tasker' : 'Support'}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {format(new Date(msg.created_at), 'HH:mm')}
                            </span>
                          </div>
                          <div className={`inline-block rounded-2xl px-3 py-2 max-w-full ${getBubbleClasses()}`}>
                            <p className="text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="flex gap-1 mt-1 flex-wrap">
                                {msg.attachments.map((url, i) => (
                                  <a 
                                    key={i} 
                                    href={url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-xs text-white/80 hover:text-white underline flex items-center gap-1"
                                  >
                                    <ImageIcon className="w-3 h-3" />
                                    Attachment {i + 1}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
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
              
              {/* Message Input - Only show if not resolved */}
              {!isResolved && (
                <div className="py-4 border-t shrink-0">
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
              )}
            </TabsContent>

            {/* Evidence Tab */}
            <TabsContent ref={evidenceScrollRef} value="evidence" className="flex-1 min-h-0 overflow-auto py-4 m-0 data-[state=inactive]:hidden">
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
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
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
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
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
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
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
        </div>

        {/* Fixed Bottom Bar - Only show if not resolved */}
        {!isResolved && (
          <div className="border-t bg-background p-4 flex justify-end shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            <Button
              onClick={() => setShowDecisionPanel(true)}
              size="lg"
              className="h-11 px-6"
            >
              <Gavel className="w-5 h-5 mr-2" />
              Make Decision
            </Button>
          </div>
        )}

        {/* Resolved Banner - Show when already resolved */}
        {isResolved && (
          <div className="border-t bg-green-50 dark:bg-green-950/30 p-4 shrink-0">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div className="flex-1">
                <p className="font-medium text-green-800 dark:text-green-200">Escalation Resolved</p>
                <p className="text-sm text-green-600 dark:text-green-400">
                  {latestAmendment?.marketplace_decided_at && 
                    `Decided on ${format(new Date(latestAmendment.marketplace_decided_at), 'MMM d, yyyy \'at\' HH:mm')}`}
                </p>
              </div>
            </div>
          </div>
        )}

      {/* Decision Dialog */}
      <Dialog open={showDecisionPanel} onOpenChange={setShowDecisionPanel}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gavel className="w-5 h-5" />
              Make Decision
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 pt-2">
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
                    <Label>Fair Discount Amount (R) <span className="text-destructive">*</span></Label>
                    <Input
                      type="number"
                      min={1}
                      max={details.escrow?.amount || details.task.budget}
                      placeholder={`Client requested: R${latestAmendment?.proposed_refund || 0}`}
                      value={decisionValues.discount}
                      onChange={(e) => setDecisionValues(prev => ({ ...prev, discount: e.target.value }))}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Task budget: R{details.task.budget?.toLocaleString()} • Escrow: R{details.escrow?.amount?.toLocaleString() || 'N/A'}
                    </p>
                    {decisionValues.discount && Number(decisionValues.discount) > (details.escrow?.amount || details.task.budget) && (
                      <p className="text-xs text-destructive">Discount cannot exceed escrow amount</p>
                    )}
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
        </DialogContent>
      </Dialog>

      {/* Task Details Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <span>Task Details</span>
              <Badge variant="outline">{details.task.status?.replace(/_/g, ' ')}</Badge>
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh] pr-4">
            <div className="space-y-6">
              {/* Task Title & Description */}
              <div>
                <h3 className="text-lg font-semibold mb-2">{details.task.title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{details.task.description}</p>
              </div>

              <Separator />

              {/* Task Meta */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Budget</p>
                    <p className="font-semibold">R{details.task.budget?.toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Location</p>
                    <p className="font-medium">{details.task.location || 'Remote'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Created</p>
                    <p className="font-medium">{format(new Date(details.task.created_at), 'dd MMM yyyy')}</p>
                  </div>
                </div>
                {details.task.category_slug && (
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className="font-medium">{details.task.category_slug.replace(/-/g, ' ')}</p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Client Info */}
              <div>
                <h4 className="text-sm font-semibold mb-3">Client</h4>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={details.client?.avatar_url || undefined} />
                    <AvatarFallback>
                      {details.client?.first_name?.[0]}{details.client?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{details.client?.first_name} {details.client?.last_name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{details.client?.user_id?.slice(0, 8)}...</p>
                  </div>
                </div>
              </div>

              {/* Tasker Info */}
              {details.tasker && (
                <div>
                  <h4 className="text-sm font-semibold mb-3">Assigned Tasker</h4>
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={details.tasker?.avatar_url || undefined} />
                      <AvatarFallback>
                        {details.tasker?.first_name?.[0]}{details.tasker?.last_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{details.tasker?.first_name} {details.tasker?.last_name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{details.tasker?.user_id?.slice(0, 8)}...</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Escrow Info */}
              {details.escrow && (
                <>
                  <Separator />
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Escrow</h4>
                    <div className="p-3 bg-muted rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Status</span>
                        <Badge variant="outline">{details.escrow.status?.replace(/_/g, ' ')}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Amount</span>
                        <span className="font-semibold">R{details.escrow.amount?.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Task Attachments */}
              {details.task.attachments && details.task.attachments.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Task Attachments</h4>
                    <div className="grid grid-cols-4 gap-2">
                      {details.task.attachments.map((url, i) => (
                        <a 
                          key={i} 
                          href={url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="aspect-square rounded-lg bg-muted overflow-hidden hover:opacity-80 transition-opacity border"
                        >
                          <img src={url} alt={`Attachment ${i + 1}`} className="object-cover w-full h-full" />
                        </a>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Debug Info */}
              <Separator />
              <div className="text-xs text-muted-foreground space-y-1">
                <p><strong>Task ID:</strong> {details.task.id}</p>
                <p><strong>Client ID:</strong> {details.client?.user_id}</p>
                {details.bid && <p><strong>Bid ID:</strong> {details.bid.id}</p>}
                {details.escrow && <p><strong>Escrow ID:</strong> {details.escrow.id}</p>}
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EscalationReview;
