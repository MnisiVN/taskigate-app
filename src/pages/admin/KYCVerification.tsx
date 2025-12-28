import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminKYC, useUserKYCDocuments, useApproveKYC, useRejectKYC, useRequestRevision, KYCDocument } from '@/hooks/useAdminKYC';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { format, formatDistanceToNow } from 'date-fns';
import { 
  CheckCircle, 
  XCircle, 
  FileText, 
  ExternalLink, 
  Clock, 
  User, 
  MapPin, 
  Phone, 
  CreditCard,
  Calendar,
  RotateCcw,
  ChevronRight,
  Eye,
  AlertTriangle,
  X,
  Image as ImageIcon,
  Download,
  ZoomIn
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

type KYCStatus = 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'all';

const KYCVerification = () => {
  const [tab, setTab] = useState<KYCStatus>('pending');
  const [selectedCase, setSelectedCase] = useState<KYCDocument | null>(null);
  const [actionDialog, setActionDialog] = useState<{ type: 'reject' | 'revision' | null; doc: KYCDocument | null }>({
    type: null,
    doc: null,
  });
  const [actionReason, setActionReason] = useState('');
  const [documentPreviewUrl, setDocumentPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const { data: documents, isLoading } = useAdminKYC(tab);
  const { data: userDocuments } = useUserKYCDocuments(selectedCase?.user_id || null);
  const approveKYC = useApproveKYC();
  const rejectKYC = useRejectKYC();
  const requestRevision = useRequestRevision();

  // Load document preview when case is selected
  useEffect(() => {
    if (selectedCase) {
      loadDocumentPreview(selectedCase.file_path);
    } else {
      setDocumentPreviewUrl(null);
    }
  }, [selectedCase]);

  const loadDocumentPreview = async (filePath: string) => {
    setPreviewLoading(true);
    try {
      const { data } = await supabase.storage.from('kyc-documents').createSignedUrl(filePath, 3600);
      setDocumentPreviewUrl(data?.signedUrl || null);
    } catch (error) {
      console.error('Failed to load document preview', error);
    } finally {
      setPreviewLoading(false);
    }
  };

  const getStatusBadge = (status: string, size: 'sm' | 'default' = 'default') => {
    const baseClass = size === 'sm' ? 'text-xs px-2 py-0.5' : '';
    switch (status) {
      case 'approved':
        return <Badge className={cn('bg-green-500/10 text-green-500 border-green-500/20', baseClass)}><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className={baseClass}><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      case 'revision_requested':
        return <Badge className={cn('bg-amber-500/10 text-amber-500 border-amber-500/20', baseClass)}><RotateCcw className="w-3 h-3 mr-1" />Revision</Badge>;
      default:
        return <Badge className={cn('bg-blue-500/10 text-blue-500 border-blue-500/20', baseClass)}><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const handleAction = () => {
    if (!actionDialog.doc || !actionReason) return;

    if (actionDialog.type === 'reject') {
      rejectKYC.mutate({
        documentId: actionDialog.doc.id,
        reason: actionReason,
      });
    } else if (actionDialog.type === 'revision') {
      requestRevision.mutate({
        documentId: actionDialog.doc.id,
        notes: actionReason,
      });
    }
    
    setActionDialog({ type: null, doc: null });
    setActionReason('');
    setSelectedCase(null);
  };

  const handleApprove = (doc: KYCDocument) => {
    approveKYC.mutate(doc.id);
    setSelectedCase(null);
  };

  const openInNewTab = async (filePath: string) => {
    const { data } = await supabase.storage.from('kyc-documents').createSignedUrl(filePath, 3600);
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  const getCaseCounts = () => {
    // Get counts for badges
    const pending = documents?.filter(d => d.status === 'pending').length || 0;
    const revision = documents?.filter(d => d.status === 'revision_requested').length || 0;
    return { pending, revision };
  };

  return (
    <AdminLayout>
      <div className="flex flex-col h-[calc(100vh-120px)]">
        {/* Header */}
        <div className="flex-shrink-0 pb-4">
          <h1 className="text-3xl font-bold">KYC Verification</h1>
          <p className="text-muted-foreground">
            Review and verify identity documents - Ballerine-style case management
          </p>
        </div>

        {/* Main Content - Split View */}
        <div className="flex-1 flex gap-4 min-h-0">
          {/* Left Panel - Case Queue */}
          <div className="w-1/2 flex flex-col min-h-0">
            <Card className="flex-1 flex flex-col min-h-0">
              <CardHeader className="flex-shrink-0 pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Case Queue</CardTitle>
                  <Select value={tab} onValueChange={(v) => { setTab(v as KYCStatus); setSelectedCase(null); }}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3 text-blue-500" />
                          Pending Review
                        </div>
                      </SelectItem>
                      <SelectItem value="revision_requested">
                        <div className="flex items-center gap-2">
                          <RotateCcw className="w-3 h-3 text-amber-500" />
                          Revision Requested
                        </div>
                      </SelectItem>
                      <SelectItem value="approved">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-3 h-3 text-green-500" />
                          Approved
                        </div>
                      </SelectItem>
                      <SelectItem value="rejected">
                        <div className="flex items-center gap-2">
                          <XCircle className="w-3 h-3 text-red-500" />
                          Rejected
                        </div>
                      </SelectItem>
                      <SelectItem value="all">All Cases</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="flex-1 p-0 min-h-0">
                <ScrollArea className="h-full">
                  {isLoading ? (
                    <div className="space-y-2 p-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 border rounded-lg">
                          <Skeleton className="h-10 w-10 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : documents?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No {tab === 'all' ? '' : tab} cases found</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {documents?.map((doc) => (
                        <button
                          key={doc.id}
                          onClick={() => setSelectedCase(doc)}
                          className={cn(
                            'w-full flex items-center gap-3 p-4 text-left hover:bg-muted/50 transition-colors',
                            selectedCase?.id === doc.id && 'bg-muted'
                          )}
                        >
                          <Avatar className="h-10 w-10 flex-shrink-0">
                            <AvatarImage src={doc.profile?.avatar_url || undefined} />
                            <AvatarFallback className="text-xs">
                              {doc.profile?.first_name?.[0]}{doc.profile?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium truncate">
                                {doc.profile?.first_name} {doc.profile?.last_name}
                              </p>
                              {getStatusBadge(doc.status, 'sm')}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                              <span className="capitalize">{doc.document_type.replace(/_/g, ' ')}</span>
                              <span>•</span>
                              <span>{formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}</span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Case Details */}
          <div className="w-1/2 flex flex-col min-h-0">
            {selectedCase ? (
              <Card className="flex-1 flex flex-col min-h-0">
                <CardHeader className="flex-shrink-0 pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={selectedCase.profile?.avatar_url || undefined} />
                        <AvatarFallback>
                          {selectedCase.profile?.first_name?.[0]}{selectedCase.profile?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle>
                          {selectedCase.profile?.first_name} {selectedCase.profile?.last_name}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">Case #{selectedCase.id.slice(0, 8)}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setSelectedCase(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 p-0 min-h-0">
                  <ScrollArea className="h-full">
                    <div className="p-4 space-y-6">
                      {/* Status Banner */}
                      <div className={cn(
                        'p-3 rounded-lg flex items-center gap-3',
                        selectedCase.status === 'pending' && 'bg-blue-500/10 border border-blue-500/20',
                        selectedCase.status === 'approved' && 'bg-green-500/10 border border-green-500/20',
                        selectedCase.status === 'rejected' && 'bg-red-500/10 border border-red-500/20',
                        selectedCase.status === 'revision_requested' && 'bg-amber-500/10 border border-amber-500/20'
                      )}>
                        {getStatusBadge(selectedCase.status)}
                        <span className="text-sm">
                          {selectedCase.status === 'pending' && 'Awaiting verification review'}
                          {selectedCase.status === 'approved' && 'Identity verified successfully'}
                          {selectedCase.status === 'rejected' && 'Verification failed'}
                          {selectedCase.status === 'revision_requested' && 'Additional documents requested'}
                        </span>
                      </div>

                      {/* User Profile Info */}
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Applicant Details</h3>
                        <div className="grid grid-cols-2 gap-3">
                          {selectedCase.profile?.location && (
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span>{selectedCase.profile.location}</span>
                            </div>
                          )}
                          {selectedCase.profile?.phone && (
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              <span>{selectedCase.profile.phone}</span>
                            </div>
                          )}
                          {selectedCase.profile?.id_number && (
                            <div className="flex items-center gap-2 text-sm">
                              <CreditCard className="h-4 w-4 text-muted-foreground" />
                              <span className="font-mono">{selectedCase.profile.id_number}</span>
                            </div>
                          )}
                          {selectedCase.profile?.created_at && (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span>Joined {format(new Date(selectedCase.profile.created_at), 'MMM yyyy')}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <Separator />

                      {/* Document Preview */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Document Preview</h3>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => openInNewTab(selectedCase.file_path)}>
                              <ZoomIn className="h-3 w-3 mr-1" />
                              Full View
                            </Button>
                          </div>
                        </div>
                        
                        <div className="bg-muted rounded-lg p-2">
                          <div className="text-xs text-muted-foreground mb-2 flex items-center justify-between">
                            <span className="capitalize font-medium">{selectedCase.document_type.replace(/_/g, ' ')}</span>
                            <span className="truncate max-w-[200px]">{selectedCase.file_name}</span>
                          </div>
                          
                          {previewLoading ? (
                            <div className="aspect-video bg-background rounded flex items-center justify-center">
                              <Skeleton className="w-full h-full" />
                            </div>
                          ) : documentPreviewUrl ? (
                            <div className="aspect-video bg-background rounded overflow-hidden cursor-pointer" onClick={() => openInNewTab(selectedCase.file_path)}>
                              <img 
                                src={documentPreviewUrl} 
                                alt="Document preview" 
                                className="w-full h-full object-contain"
                                onError={() => setDocumentPreviewUrl(null)}
                              />
                            </div>
                          ) : (
                            <div className="aspect-video bg-background rounded flex items-center justify-center">
                              <div className="text-center text-muted-foreground">
                                <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">Preview unavailable</p>
                                <Button variant="link" size="sm" onClick={() => openInNewTab(selectedCase.file_path)}>
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  Open document
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* All User Documents */}
                      {userDocuments && userDocuments.length > 1 && (
                        <>
                          <Separator />
                          <div className="space-y-3">
                            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                              All Documents ({userDocuments.length})
                            </h3>
                            <div className="space-y-2">
                              {userDocuments.map((doc) => (
                                <div 
                                  key={doc.id} 
                                  className={cn(
                                    'flex items-center justify-between p-2 rounded-lg border cursor-pointer hover:bg-muted/50',
                                    doc.id === selectedCase.id && 'border-primary bg-primary/5'
                                  )}
                                  onClick={() => setSelectedCase(doc)}
                                >
                                  <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                      <p className="text-sm font-medium capitalize">{doc.document_type.replace(/_/g, ' ')}</p>
                                      <p className="text-xs text-muted-foreground">{format(new Date(doc.created_at), 'PPp')}</p>
                                    </div>
                                  </div>
                                  {getStatusBadge(doc.status, 'sm')}
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Rejection/Revision Notes */}
                      {selectedCase.rejection_reason && (
                        <>
                          <Separator />
                          <div className="space-y-2">
                            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Rejection Reason</h3>
                            <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                              <p className="text-sm">{selectedCase.rejection_reason}</p>
                            </div>
                          </div>
                        </>
                      )}

                      {selectedCase.revision_notes && (
                        <>
                          <Separator />
                          <div className="space-y-2">
                            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Revision Notes</h3>
                            <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                              <p className="text-sm">{selectedCase.revision_notes}</p>
                              {selectedCase.revision_requested_at && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  Requested {format(new Date(selectedCase.revision_requested_at), 'PPp')}
                                </p>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Timeline */}
                      <Separator />
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Timeline</h3>
                        <div className="space-y-3 text-sm">
                          <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                            <span className="text-muted-foreground">Submitted</span>
                            <span className="ml-auto">{format(new Date(selectedCase.created_at), 'PPp')}</span>
                          </div>
                          {selectedCase.reviewed_at && (
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                'w-2 h-2 rounded-full',
                                selectedCase.status === 'approved' && 'bg-green-500',
                                selectedCase.status === 'rejected' && 'bg-red-500',
                                selectedCase.status === 'revision_requested' && 'bg-amber-500'
                              )} />
                              <span className="text-muted-foreground capitalize">{selectedCase.status.replace(/_/g, ' ')}</span>
                              <span className="ml-auto">{format(new Date(selectedCase.reviewed_at), 'PPp')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </ScrollArea>
                </CardContent>

                {/* Action Buttons */}
                {selectedCase.status === 'pending' && (
                  <div className="flex-shrink-0 p-4 border-t bg-muted/30">
                    <div className="flex gap-2">
                      <Button 
                        className="flex-1"
                        onClick={() => handleApprove(selectedCase)}
                        disabled={approveKYC.isPending}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button 
                        variant="outline"
                        className="flex-1"
                        onClick={() => setActionDialog({ type: 'revision', doc: selectedCase })}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Request Revision
                      </Button>
                      <Button 
                        variant="destructive"
                        className="flex-1"
                        onClick={() => setActionDialog({ type: 'reject', doc: selectedCase })}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <Eye className="h-16 w-16 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">Select a case to review</p>
                  <p className="text-sm">Click on a case from the queue to view details</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Action Dialog */}
      <Dialog open={!!actionDialog.type} onOpenChange={(open) => !open && setActionDialog({ type: null, doc: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.type === 'reject' ? 'Reject Document' : 'Request Revision'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog.type === 'reject' 
                ? 'This will permanently reject the document. The user will need to submit a new document.'
                : 'Request the user to re-upload their document with specific corrections.'
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{actionDialog.type === 'reject' ? 'Rejection Reason' : 'Revision Instructions'}</Label>
              <Textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder={
                  actionDialog.type === 'reject'
                    ? 'Document is fraudulent, expired, or invalid...'
                    : 'Please re-upload a clearer photo of your ID. Ensure all corners are visible...'
                }
                rows={4}
              />
            </div>
            {actionDialog.type === 'reject' && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-lg text-sm">
                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0" />
                <p className="text-destructive">This action cannot be undone.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog({ type: null, doc: null })}>
              Cancel
            </Button>
            <Button 
              variant={actionDialog.type === 'reject' ? 'destructive' : 'default'}
              onClick={handleAction} 
              disabled={!actionReason || rejectKYC.isPending || requestRevision.isPending}
            >
              {actionDialog.type === 'reject' ? 'Reject Document' : 'Request Revision'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default KYCVerification;