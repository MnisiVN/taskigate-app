import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock, CheckCircle2, XCircle } from "lucide-react";
import { useDisputes } from "@/hooks/useDisputes";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const DisputesTab = () => {
  const { data: allDisputes, isLoading } = useDisputes();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) setUserId(session.user.id);
    };
    loadUser();
  }, []);

  const disputes = allDisputes?.filter((d) => d.opener_id === userId) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return (
          <Badge variant="outline" className="border-orange-500 text-orange-600">
            <Clock className="h-3 w-3 mr-1" />
            Open
          </Badge>
        );
      case "resolved":
        return (
          <Badge variant="outline" className="border-green-500 text-green-600">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Resolved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="outline" className="border-red-500 text-red-600">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
      <div className="space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
              </div>
            </Card>
          ))}
        </div>
        
        {/* Disputes list */}
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-4 w-40" />
              </div>
            </Card>
          ))}
        </div>
      </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Disputes Overview */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Disputes</p>
              <p className="text-3xl font-bold">{disputes.length}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-muted-foreground" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Open Disputes</p>
              <p className="text-3xl font-bold">
                {disputes.filter((d) => d.status === "open").length}
              </p>
            </div>
            <Clock className="h-8 w-8 text-orange-500" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Resolved</p>
              <p className="text-3xl font-bold">
                {disputes.filter((d) => d.status === "resolved").length}
              </p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </div>
        </Card>
      </div>

      {/* Disputes List */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-6">My Disputes</h2>
        {disputes.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
            <h3 className="text-lg font-semibold mb-2">No Disputes</h3>
            <p className="text-muted-foreground">
              You haven't opened any disputes. Keep up the good work!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {disputes.map((dispute) => (
              <Card key={dispute.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusBadge(dispute.status)}
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(dispute.created_at), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                    {dispute.task && (
                      <h3 className="font-semibold mb-1">Task: {dispute.task.title}</h3>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Reason:</span>
                    <p className="text-muted-foreground mt-1">{dispute.reason}</p>
                  </div>

                  {dispute.evidence_urls && dispute.evidence_urls.length > 0 && (
                    <div>
                      <span className="font-medium">Evidence:</span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {dispute.evidence_urls.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline"
                          >
                            Evidence {idx + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {dispute.resolution && (
                    <div className="pt-2 mt-2 border-t">
                      <span className="font-medium">Resolution:</span>
                      <p className="text-muted-foreground mt-1">{dispute.resolution}</p>
                      {dispute.resolved_at && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Resolved on {format(new Date(dispute.resolved_at), "MMM d, yyyy")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* Dispute Guidelines */}
      <Card className="p-6 bg-muted/50">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-500" />
          Dispute Guidelines
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Disputes must be opened within 24 hours of completion request</li>
          <li>• Provide clear evidence to support your claim</li>
          <li>• Admin will review and resolve disputes within 3-5 business days</li>
          <li>• Be professional and factual in your dispute description</li>
        </ul>
      </Card>
    </div>
  );
};
