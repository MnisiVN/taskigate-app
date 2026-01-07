import { useState, useEffect } from 'react';
import { 
  useAdminKYCCases, 
  useApproveCase, 
  useRejectCase, 
  useApproveKYC, 
  useRejectKYC, 
  useRequestRevision, 
  KYCCase, 
  KYCDocument 
} from '@/hooks/useAdminKYC';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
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
  ZoomIn,
  Files,
  Search
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

type KYCStatus = 'pending' | 'approved' | 'rejected' | 'revision_requested' | 'all';

const KYCVerification = () => {
  const [tab, setTab] = useState<KYCStatus>('pending');
  const [selectedCase, setSelectedCase] = useState<KYCCase | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<KYCDocument | null>(null);
  const [actionDialog, setActionDialog] = useState<{ type: 'reject' | 'revision' | null; target: 'case' | 'document' }>({
    type: null,
    target: 'case',
  });
  const [actionReason, setActionReason] = useState('');
  const [documentPreviewUrl, setDocumentPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: cases, isLoading } = useAdminKYCCases(tab);
  const approveCase = useApproveCase();
  const rejectCase = useRejectCase();
  const approveKYC = useApproveKYC();
  const rejectKYC = useRejectKYC();
  const requestRevision = useRequestRevision();

  // Load document preview when document is selected
  useEffect(() => {
    if (selectedDocument) {
      loadDocumentPreview(selectedDocument.file_path);
    } else if (selectedCase?.documents[0]) {
      // Default to first document
      setSelectedDocument(selectedCase.documents[0]);
    }
  }, [selectedDocument, selectedCase]);

  // Reset selected document when case changes
  useEffect(() => {
    if (selectedCase) {
      setSelectedDocument(selectedCase.documents[0] || null);
    } else {
      setSelectedDocument(null);
      setDocumentPreviewUrl(null);
    }
  }, [selectedCase?.user_id]);

  // Auto-deselect case if it's no longer in the filtered list (e.g., status changed)
  useEffect(() => {
    if (selectedCase && cases) {
      const stillExists = cases.some(c => c.user_id === selectedCase.user_id);
      if (!stillExists) {
        setSelectedCase(null);
        setSelectedDocument(null);
        setDocumentPreviewUrl(null);
      } else {
        // Update the selected case with latest data
        const updatedCase = cases.find(c => c.user_id === selectedCase.user_id);
        if (updatedCase) {
          setSelectedCase(updatedCase);
          // Update selected document if it still exists, otherwise select first
          if (selectedDocument) {
            const updatedDoc = updatedCase.documents.find(d => d.id === selectedDocument.id);
            if (updatedDoc) {
              setSelectedDocument(updatedDoc);
            } else {
              setSelectedDocument(updatedCase.documents[0] || null);
            }
          }
        }
      }
    }
  }, [cases]);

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
        return <Badge className={cn('bg-green-500 text-white border-green-600', baseClass)}><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className={baseClass}><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      case 'revision_requested':
        return <Badge className={cn('bg-amber-500 text-white border-amber-600', baseClass)}><RotateCcw className="w-3 h-3 mr-1" />Revision</Badge>;
      default:
        return <Badge className={cn('bg-blue-500 text-white border-blue-600', baseClass)}><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const handleCaseAction = () => {
    if (!selectedCase || !actionReason) return;

    if (actionDialog.type === 'reject') {
      rejectCase.mutate({
        userId: selectedCase.user_id,
        reason: actionReason,
      });
    }
    
    setActionDialog({ type: null, target: 'case' });
    setActionReason('');
    setSelectedCase(null);
  };

  const handleDocumentAction = () => {
    if (!selectedDocument || !actionReason) return;

    if (actionDialog.type === 'reject') {
      rejectKYC.mutate({
        documentId: selectedDocument.id,
        reason: actionReason,
      });
    } else if (actionDialog.type === 'revision') {
      requestRevision.mutate({
        documentId: selectedDocument.id,
        notes: actionReason,
      });
    }
    
    setActionDialog({ type: null, target: 'document' });
    setActionReason('');
  };

  const handleApproveCase = () => {
    if (!selectedCase) return;
    approveCase.mutate(selectedCase.user_id);
    setSelectedCase(null);
  };

  const handleApproveDocument = () => {
    if (!selectedDocument) return;
    approveKYC.mutate(selectedDocument.id);
  };

  const openInNewTab = async (filePath: string) => {
    const { data } = await supabase.storage.from('kyc-documents').createSignedUrl(filePath, 3600);
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  const hasPendingDocuments = selectedCase?.documents.some(d => d.status === 'pending' || d.status === 'revision_requested');

  return (
    <div className="flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 pb-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">KYC Verification</h1>
            <p className="text-sm text-muted-foreground">
              Review and verify identity documents
            </p>
          </div>
          <Select value={tab} onValueChange={(v) => { setTab(v as KYCStatus); setSelectedCase(null); }}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">
                <div className="flex items-center gap-2">
                  <Clock className="w-3 h-3 text-blue-500" />
                  Pending
                </div>
              </SelectItem>
              <SelectItem value="revision_requested">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-3 h-3 text-amber-500" />
                  Revision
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

        {/* Main Content - Split View */}
        <div className="flex-1 flex gap-4 min-h-0">
          {/* Left Panel - Case Queue */}
          <div className="w-1/3 flex flex-col min-h-0">
            <Card className="flex-1 flex flex-col min-h-0">
              <CardHeader className="flex-shrink-0 pb-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search cases..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9"
                  />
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
                  ) : (() => {
                    const filteredCases = (cases || []).filter((kycCase) => {
                      if (!searchQuery.trim()) return true;
                      const query = searchQuery.toLowerCase();
                      const fullName = `${kycCase.profile?.first_name || ''} ${kycCase.profile?.last_name || ''}`.toLowerCase();
                      const idNumber = kycCase.profile?.id_number?.toLowerCase() || '';
                      return fullName.includes(query) || idNumber.includes(query);
                    });

                    if (filteredCases.length === 0) {
                      return (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">
                            {searchQuery
                              ? 'No matching cases'
                              : `No ${tab === 'all' ? '' : tab} cases found`}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="divide-y">
                        {filteredCases.map((kycCase) => (
                          <button
                            key={kycCase.user_id}
                            onClick={() => setSelectedCase(kycCase)}
                            className={cn(
                              'w-full flex items-center gap-3 p-4 text-left hover:bg-muted/50 transition-colors',
                              selectedCase?.user_id === kycCase.user_id && 'bg-muted'
                            )}
                          >
                            <Avatar className="h-10 w-10 flex-shrink-0">
                              <AvatarImage src={kycCase.profile?.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {kycCase.profile?.first_name?.[0]}
                                {kycCase.profile?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-medium truncate">
                                  {kycCase.profile?.first_name} {kycCase.profile?.last_name}
                                </p>
                                {getStatusBadge(kycCase.caseStatus, 'sm')}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                <Files className="h-3 w-3" />
                                <span>
                                  {kycCase.documents.length} doc
                                  {kycCase.documents.length !== 1 ? 's' : ''}
                                </span>
                                <span>•</span>
                                <span>
                                  {formatDistanceToNow(new Date(kycCase.latestActivity), {
                                    addSuffix: true,
                                  })}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Case Details */}
          <div className="w-2/3 flex flex-col min-h-0">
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
                        <p className="text-sm text-muted-foreground">
                          {selectedCase.documents.length} document{selectedCase.documents.length !== 1 ? 's' : ''} submitted
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasPendingDocuments && (
                        <>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => setActionDialog({ type: 'reject', target: 'case' })}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                          <Button 
                            size="sm"
                            onClick={handleApproveCase}
                            disabled={approveCase.isPending}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                        </>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => setSelectedCase(null)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 p-0 min-h-0 flex">
                  {/* Document Tabs */}
                  <div className="w-1/3 border-r">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Documents</h3>
                    </div>
                    <ScrollArea className="h-[calc(100%-45px)]">
                      <div className="p-2 space-y-2">
                        {selectedCase.documents.map((doc) => (
                          <button
                            key={doc.id}
                            onClick={() => setSelectedDocument(doc)}
                            className={cn(
                              'w-full flex items-center gap-3 p-3 rounded-lg border text-left hover:bg-muted/50 transition-colors',
                              selectedDocument?.id === doc.id && 'border-primary bg-primary/5'
                            )}
                          >
                            <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium capitalize truncate">
                                {doc.document_type.replace(/_/g, ' ')}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(doc.created_at), 'PP')}
                              </p>
                            </div>
                            {getStatusBadge(doc.status, 'sm')}
                          </button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Document Details */}
                  <div className="w-2/3 flex flex-col">
                    <ScrollArea className="flex-1">
                      <div className="p-4 space-y-4">
                        {/* Applicant Info */}
                        <div className="space-y-2">
                          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Personal Info</h3>
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            {selectedCase.profile?.location && (
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{selectedCase.profile.location}</span>
                              </div>
                            )}
                            {selectedCase.profile?.phone && (
                              <div className="flex items-center gap-2">
                                <Phone className="h-4 w-4 text-muted-foreground" />
                                <span>{selectedCase.profile.phone}</span>
                              </div>
                            )}
                            {selectedCase.profile?.id_number && (
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                                <span className="font-mono">{selectedCase.profile.id_number}</span>
                              </div>
                            )}
                            {selectedCase.profile?.created_at && (
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>Joined {format(new Date(selectedCase.profile.created_at), 'MMM yyyy')}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <Separator />

                        {/* Document Preview */}
                        {selectedDocument && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Document Preview</h3>
                                <p className="text-xs text-muted-foreground mt-1 capitalize">
                                  {selectedDocument.document_type.replace(/_/g, ' ')} • {selectedDocument.file_name}
                                </p>
                              </div>
                              <Button variant="outline" size="sm" onClick={() => openInNewTab(selectedDocument.file_path)}>
                                <ZoomIn className="h-3 w-3 mr-1" />
                                Full View
                              </Button>
                            </div>
                            
                            <div className="bg-muted rounded-lg overflow-hidden">
                              {previewLoading ? (
                                <div className="h-80 flex items-center justify-center">
                                  <Skeleton className="w-full h-full" />
                                </div>
                              ) : documentPreviewUrl ? (
                                <div 
                                  className="h-80 cursor-pointer relative group"
                                  onClick={() => openInNewTab(selectedDocument.file_path)}
                                >
                                  <img 
                                    src={documentPreviewUrl} 
                                    alt="Document preview" 
                                    className="w-full h-full object-contain"
                                    onError={() => setDocumentPreviewUrl(null)}
                                  />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <ExternalLink className="h-8 w-8 text-white" />
                                  </div>
                                </div>
                              ) : (
                                <div className="h-80 flex items-center justify-center">
                                  <div className="text-center text-muted-foreground">
                                    <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">Preview unavailable</p>
                                    <Button variant="link" size="sm" onClick={() => openInNewTab(selectedDocument.file_path)}>
                                      <ExternalLink className="h-3 w-3 mr-1" />
                                      Open document
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Document Status */}
                            <div className={cn(
                              'p-3 rounded-lg flex items-center gap-3',
                              selectedDocument.status === 'pending' && 'bg-blue-500/10 border border-blue-500/20',
                              selectedDocument.status === 'approved' && 'bg-green-500/10 border border-green-500/20',
                              selectedDocument.status === 'rejected' && 'bg-red-500/10 border border-red-500/20',
                              selectedDocument.status === 'revision_requested' && 'bg-amber-500/10 border border-amber-500/20'
                            )}>
                              {getStatusBadge(selectedDocument.status)}
                              <span className="text-sm">
                                {selectedDocument.status === 'pending' && 'Awaiting review'}
                                {selectedDocument.status === 'approved' && 'Verified'}
                                {selectedDocument.status === 'rejected' && 'Rejected'}
                                {selectedDocument.status === 'revision_requested' && 'Revision requested'}
                              </span>
                            </div>

                            {/* Rejection/Revision Notes */}
                            {selectedDocument.rejection_reason && (
                              <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                                <p className="text-sm font-medium mb-1">Rejection Reason</p>
                                <p className="text-sm">{selectedDocument.rejection_reason}</p>
                              </div>
                            )}

                            {selectedDocument.revision_notes && (
                              <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                                <p className="text-sm font-medium mb-1">Revision Notes</p>
                                <p className="text-sm">{selectedDocument.revision_notes}</p>
                                {selectedDocument.revision_requested_at && (
                                  <p className="text-xs text-muted-foreground mt-2">
                                    Requested {format(new Date(selectedDocument.revision_requested_at), 'PPp')}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Individual Document Actions */}
                            {selectedDocument.status === 'pending' && (
                              <div className="flex gap-2 pt-2 justify-end">
                                <Button 
                                  variant="destructive" 
                                  size="sm"
                                  className="w-32"
                                  onClick={() => setActionDialog({ type: 'reject', target: 'document' })}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                                <Button 
                                  size="sm" 
                                  className="w-32"
                                  onClick={handleApproveDocument}
                                  disabled={approveKYC.isPending}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </CardContent>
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
      <Dialog open={!!actionDialog.type} onOpenChange={(open) => !open && setActionDialog({ type: null, target: 'case' })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.type === 'reject' 
                ? (actionDialog.target === 'case' ? 'Reject Case' : 'Reject Document')
                : 'Request Revision'
              }
            </DialogTitle>
            <DialogDescription>
              {actionDialog.type === 'reject' 
                ? (actionDialog.target === 'case' 
                    ? 'This will reject all pending documents for this user.'
                    : 'This will reject this document. The user will need to submit a new one.')
                : 'Request the user to re-upload this document with specific corrections.'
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
            <Button variant="outline" onClick={() => setActionDialog({ type: null, target: 'case' })}>
              Cancel
            </Button>
            <Button 
              variant={actionDialog.type === 'reject' ? 'destructive' : 'default'}
              onClick={actionDialog.target === 'case' ? handleCaseAction : handleDocumentAction} 
              disabled={!actionReason || rejectCase.isPending || rejectKYC.isPending || requestRevision.isPending}
            >
              {actionDialog.type === 'reject' 
                ? (actionDialog.target === 'case' ? 'Reject Case' : 'Reject Document')
                : 'Request Revision'
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default KYCVerification;
