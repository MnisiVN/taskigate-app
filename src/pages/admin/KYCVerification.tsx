import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminKYC, useApproveKYC, useRejectKYC, KYCDocument } from '@/hooks/useAdminKYC';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { CheckCircle, XCircle, FileText, ExternalLink, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const KYCVerification = () => {
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; doc: KYCDocument | null }>({
    open: false,
    doc: null,
  });
  const [rejectReason, setRejectReason] = useState('');

  const { data: documents, isLoading } = useAdminKYC(tab);
  const approveKYC = useApproveKYC();
  const rejectKYC = useRejectKYC();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500/10 text-green-500"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-500"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const getDocumentUrl = async (filePath: string) => {
    const { data } = await supabase.storage.from('kyc-documents').createSignedUrl(filePath, 3600);
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    }
  };

  const handleReject = () => {
    if (rejectDialog.doc && rejectReason) {
      rejectKYC.mutate({
        documentId: rejectDialog.doc.id,
        reason: rejectReason,
      });
      setRejectDialog({ open: false, doc: null });
      setRejectReason('');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">KYC Verification</h1>
          <p className="text-muted-foreground">
            Review and approve identity verification documents
          </p>
        </div>

        <Tabs value={tab} onValueChange={(v: any) => setTab(v)}>
          <TabsList>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-6">
            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <Skeleton className="h-40 w-full mb-4" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : documents?.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No {tab} documents found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {documents?.map((doc) => (
                  <Card key={doc.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={doc.profile?.avatar_url || undefined} />
                            <AvatarFallback>
                              {doc.profile?.first_name?.[0]}{doc.profile?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle className="text-base">
                              {doc.profile?.first_name} {doc.profile?.last_name}
                            </CardTitle>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(doc.created_at), 'PPp')}
                            </p>
                          </div>
                        </div>
                        {getStatusBadge(doc.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium capitalize">
                            {doc.document_type.replace(/_/g, ' ')}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => getDocumentUrl(doc.file_path)}
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{doc.file_name}</p>
                      </div>

                      {doc.rejection_reason && (
                        <div className="p-3 bg-destructive/10 rounded-lg">
                          <p className="text-sm text-destructive">
                            <strong>Rejection Reason:</strong> {doc.rejection_reason}
                          </p>
                        </div>
                      )}

                      {doc.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            className="flex-1"
                            onClick={() => approveKYC.mutate(doc.id)}
                            disabled={approveKYC.isPending}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Approve
                          </Button>
                          <Button
                            variant="destructive"
                            className="flex-1"
                            onClick={() => setRejectDialog({ open: true, doc })}
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Reject Dialog */}
        <Dialog open={rejectDialog.open} onOpenChange={(open) => setRejectDialog({ open, doc: rejectDialog.doc })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject KYC Document</DialogTitle>
              <DialogDescription>
                Please provide a reason for rejecting this document.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Rejection Reason</Label>
                <Textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Document is unclear, expired, or doesn't match requirements..."
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectDialog({ open: false, doc: null })}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectReason}>
                Reject Document
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default KYCVerification;
