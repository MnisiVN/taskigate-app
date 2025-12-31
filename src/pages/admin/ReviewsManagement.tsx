import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Star, Trash2, Eye } from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

const ReviewsManagement = () => {
  const queryClient = useQueryClient();
  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [deleteReviewId, setDeleteReviewId] = useState<string | null>(null);

  const { data: reviews, isLoading, refetch } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data;
    },
  });

  const deleteReview = useMutation({
    mutationFn: async (reviewId: string) => {
      // Note: Reviews table doesn't allow DELETE by default
      // This would need an RLS policy update to work
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Review deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      setDeleteReviewId(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Cannot delete reviews - RLS policy restricts this action');
      setDeleteReviewId(null);
    },
  });

  const getRatingStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-3.5 w-3.5 ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
            }`}
          />
        ))}
        <span className="ml-1 text-sm font-medium">{rating}</span>
      </div>
    );
  };

  const columns = [
    {
      key: 'rating',
      header: 'Rating',
      render: (r: any) => getRatingStars(r.rating),
    },
    {
      key: 'comment',
      header: 'Comment',
      render: (r: any) => (
        <p className="text-sm line-clamp-2 max-w-xs">
          {r.comment || <span className="text-muted-foreground">No comment</span>}
        </p>
      ),
    },
    {
      key: 'context',
      header: 'Context',
      render: (r: any) => (
        <div>
          <Badge variant="outline">{r.context_type}</Badge>
          <p className="text-xs text-muted-foreground font-mono mt-1">
            {r.context_id.slice(0, 8)}...
          </p>
        </div>
      ),
    },
    {
      key: 'rater_id',
      header: 'Rater',
      render: (r: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {r.rater_id.slice(0, 8)}...
        </span>
      ),
    },
    {
      key: 'ratee_id',
      header: 'Ratee',
      render: (r: any) => (
        <span className="text-xs font-mono text-muted-foreground">
          {r.ratee_id.slice(0, 8)}...
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (r: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(r.created_at), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r: any) => (
        <div className="flex gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setSelectedReview(r)}
            title="View details"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setDeleteReviewId(r.id)}
            title="Delete review"
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Reviews</h1>
            <p className="text-muted-foreground">Manage platform reviews and ratings</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <AdminDataTable
          columns={columns}
          data={reviews || []}
          isLoading={isLoading}
          searchPlaceholder="Search reviews..."
          searchKeys={['comment', 'context_id'] as any}
          emptyMessage="No reviews found"
        />

        {/* View Review Dialog */}
        <Dialog open={!!selectedReview} onOpenChange={() => setSelectedReview(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Details</DialogTitle>
            </DialogHeader>
            {selectedReview && (
              <div className="space-y-4 py-4">
                <div>
                  <p className="text-sm text-muted-foreground">Rating</p>
                  <div className="mt-1">{getRatingStars(selectedReview.rating)}</div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Comment</p>
                  <p className="mt-1">{selectedReview.comment || 'No comment provided'}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Rater ID</p>
                    <p className="mt-1 font-mono text-xs">{selectedReview.rater_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Ratee ID</p>
                    <p className="mt-1 font-mono text-xs">{selectedReview.ratee_id}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Context Type</p>
                    <p className="mt-1">{selectedReview.context_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Context ID</p>
                    <p className="mt-1 font-mono text-xs">{selectedReview.context_id}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="mt-1">{format(new Date(selectedReview.created_at), 'dd MMM yyyy HH:mm')}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedReview(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteReviewId} onOpenChange={() => setDeleteReviewId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Review?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. The review will be permanently removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteReviewId && deleteReview.mutate(deleteReviewId)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default ReviewsManagement;