import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useStrikes, useActiveStrikeCount } from "@/hooks/useStrikes";
import { useSuspensionStatus } from "@/hooks/useSuspensionStatus";
import { AlertTriangle, CheckCircle2, Clock, FileWarning, XCircle, Ban } from "lucide-react";
import { format, formatDistanceToNow, isPast } from "date-fns";

interface StrikesSectionProps {
  userId: string;
}

const StrikesSection = ({ userId }: StrikesSectionProps) => {
  const { data: strikes, isLoading } = useStrikes(userId);
  const { data: activeCount } = useActiveStrikeCount(userId);
  const { data: suspensionStatus } = useSuspensionStatus(userId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  const activeStrikes = strikes?.filter(
    (s) => !s.revoked_at && (!s.expires_at || !isPast(new Date(s.expires_at)))
  ) || [];
  const expiredOrRevokedStrikes = strikes?.filter(
    (s) => s.revoked_at || (s.expires_at && isPast(new Date(s.expires_at)))
  ) || [];

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "minor":
        return "bg-warning/10 text-warning border-warning/30";
      case "major":
        return "bg-orange-500/10 text-orange-600 border-orange-500/30";
      case "critical":
        return "bg-destructive/10 text-destructive border-destructive/30";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "minor":
        return <AlertTriangle className="h-4 w-4" />;
      case "major":
        return <FileWarning className="h-4 w-4" />;
      case "critical":
        return <XCircle className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Suspension Banner */}
      {suspensionStatus?.isSuspended && (
        <Card className="rounded-xl border-destructive/50 bg-destructive/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-destructive/20 flex items-center justify-center shrink-0">
                <Ban className="h-6 w-6 text-destructive" />
              </div>
              <div className="flex-1">
                <p className="text-lg font-bold text-destructive">Account Suspended</p>
                <p className="text-sm text-muted-foreground">
                  Your account is suspended for {suspensionStatus.daysRemaining} more day{suspensionStatus.daysRemaining !== 1 ? 's' : ''}.
                  You cannot bid on new tasks during this period.
                </p>
                {suspensionStatus.suspendedUntil && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Suspension ends: {format(suspensionStatus.suspendedUntil, "MMM d, yyyy 'at' h:mm a")}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Card */}
      <Card className={`rounded-xl ${activeCount && activeCount > 0 ? "border-warning/30 bg-warning/5" : "border-success/30 bg-success/5"}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className={`h-12 w-12 rounded-full flex items-center justify-center ${
              activeCount && activeCount > 0 
                ? "bg-warning/10" 
                : "bg-success/10"
            }`}>
              {activeCount && activeCount > 0 ? (
                <AlertTriangle className="h-6 w-6 text-warning" />
              ) : (
                <CheckCircle2 className="h-6 w-6 text-success" />
              )}
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold">
                {activeCount || 0} Active Strike{activeCount !== 1 ? "s" : ""}
              </p>
              <p className="text-sm text-muted-foreground">
                {activeCount && activeCount > 0
                  ? "Active strikes may affect your account standing"
                  : "Your account is in good standing"}
              </p>
            </div>
          </div>
          {activeCount && activeCount >= 3 && !suspensionStatus?.isSuspended && (
            <div className="mt-3 p-3 bg-destructive/10 rounded-lg border border-destructive/30">
              <p className="text-sm text-destructive font-medium">
                Warning: Accounts with 3 or more active strikes may face restrictions.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Strikes */}
      {activeStrikes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground px-1">
            ACTIVE STRIKES
          </h3>
          {activeStrikes.map((strike) => (
            <Card key={strike.id} className="rounded-xl">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${getSeverityColor(strike.severity)}`}>
                    {getSeverityIcon(strike.severity)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={getSeverityColor(strike.severity)}>
                        {strike.severity.charAt(0).toUpperCase() + strike.severity.slice(1)}
                      </Badge>
                      {strike.expires_at && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Expires {formatDistanceToNow(new Date(strike.expires_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium">{strike.reason}</p>
                    {strike.task?.title && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Related to: {strike.task.title}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      Issued {format(new Date(strike.issued_at), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Expired/Revoked Strikes */}
      {expiredOrRevokedStrikes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground px-1">
            STRIKE HISTORY
          </h3>
          {expiredOrRevokedStrikes.map((strike) => (
            <Card key={strike.id} className="rounded-xl opacity-60">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 bg-muted">
                    {strike.revoked_at ? (
                      <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Clock className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="bg-muted/50 text-muted-foreground">
                        {strike.revoked_at ? "Revoked" : "Expired"}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {strike.severity}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm">{strike.reason}</p>
                    {strike.revoke_reason && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Revoke reason: {strike.revoke_reason}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      {strike.revoked_at
                        ? `Revoked ${format(new Date(strike.revoked_at), "MMM d, yyyy")}`
                        : strike.expires_at
                        ? `Expired ${format(new Date(strike.expires_at), "MMM d, yyyy")}`
                        : `Issued ${format(new Date(strike.issued_at), "MMM d, yyyy")}`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {(!strikes || strikes.length === 0) && (
        <Card className="rounded-xl">
          <CardContent className="p-8 text-center">
            <div className="h-16 w-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h3 className="font-semibold text-lg mb-2">No Strikes</h3>
            <p className="text-sm text-muted-foreground">
              You have a clean record. Keep up the great work!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StrikesSection;
