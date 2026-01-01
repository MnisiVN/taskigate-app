import { Card, CardContent } from "@/components/ui/card";
import { Shield, CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface EscrowStatusCardProps {
  status: string;
  progress: number;
  timeline: {
    funded: boolean;
    started: boolean;
    delivered: boolean;
    released: boolean;
  };
}

export function EscrowStatusCard({ status, progress, timeline }: EscrowStatusCardProps) {
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_deposit':
        return 'Awaiting Payment';
      case 'escrow_funded':
        return 'Funds Secured';
      case 'in_progress':
        return 'Work In Progress';
      case 'started': // Legacy status
        return 'Task Started';
      case 'releasable':
        return 'Ready for Release';
      case 'released':
        return 'Payment Released';
      case 'refunded':
        return 'Refunded';
      case 'disputed':
        return 'Under Dispute';
      default:
        return status;
    }
  };

  const getSubtitle = (status: string) => {
    switch (status) {
      case 'pending_deposit':
        return 'Waiting for client to fund escrow';
      case 'escrow_funded':
        return 'Funds held securely via TradeSafe Escrow';
      case 'in_progress':
        return 'Work underway. Funds secured in escrow.';
      case 'started': // Legacy status
        return 'Task in progress. Funds secured.';
      case 'releasable':
        return 'Task delivered. Review and release funds.';
      case 'released':
        return 'Funds released to tasker successfully';
      case 'disputed':
        return 'Under review by TradeSafe';
      default:
        return 'Secure escrow payment';
    }
  };

  const timelineSteps = [
    { label: 'Funded', completed: timeline.funded },
    { label: 'Started', completed: timeline.started },
    { label: 'Delivered', completed: timeline.delivered },
    { label: 'Released', completed: timeline.released },
  ];

  return (
    <Card className="border-primary/20 bg-card">
      <CardContent className="p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {getStatusLabel(status)}
              </h3>
              <p className="text-xs text-muted-foreground">
                {getSubtitle(status)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold text-primary">{progress}%</div>
          </div>
        </div>

        <Progress value={progress} className="h-1.5" />

        {/* Timeline */}
        <div className="flex items-center justify-between pt-1">
          {timelineSteps.map((step, index) => (
            <div key={step.label} className="flex flex-col items-center gap-1 flex-1">
              <div className="relative flex items-center w-full">
                {index > 0 && (
                  <div
                    className={`h-0.5 flex-1 -ml-1 ${
                      timelineSteps[index - 1].completed && step.completed
                        ? 'bg-primary'
                        : 'bg-border'
                    }`}
                  />
                )}
                <div
                  className={`w-3 h-3 rounded-full border-2 ${
                    step.completed
                      ? 'bg-primary border-primary'
                      : 'bg-background border-border'
                  } ${index === 0 ? 'ml-auto' : index === timelineSteps.length - 1 ? 'mr-auto' : ''}`}
                >
                  {step.completed && (
                    <CheckCircle2 className="w-2 h-2 text-primary-foreground absolute -ml-1 -mt-1" />
                  )}
                </div>
                {index < timelineSteps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 -mr-1 ${
                      step.completed && timelineSteps[index + 1].completed
                        ? 'bg-primary'
                        : 'bg-border'
                    }`}
                  />
                )}
              </div>
              <span
                className={`text-[10px] ${
                  step.completed ? 'text-primary font-medium' : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {/* TradeSafe branding */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          <Shield className="w-3 h-3 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            Secured by TradeSafe Escrow
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
