import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useKYCDocuments, KYCDocument } from "@/hooks/useKYCDocuments";
import { 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  AlertTriangle,
  FileText,
  RefreshCw,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { format } from "date-fns";

interface KYCStatusPageProps {
  onStartVerification: () => void;
  onResubmitDocument?: (docType: string) => void;
}

const DOCUMENT_LABELS: Record<string, string> = {
  'id_front': 'ID Document (Front)',
  'id_back': 'ID Document (Back)',
  'selfie': 'Selfie Photo',
  'proof_of_address': 'Proof of Address'
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'approved':
      return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    case 'pending':
      return <Clock className="h-5 w-5 text-yellow-500" />;
    case 'rejected':
      return <XCircle className="h-5 w-5 text-red-500" />;
    case 'revision_requested':
      return <AlertTriangle className="h-5 w-5 text-orange-500" />;
    default:
      return <FileText className="h-5 w-5 text-muted-foreground" />;
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'approved':
      return 'Approved';
    case 'pending':
      return 'Under Review';
    case 'rejected':
      return 'Rejected';
    case 'revision_requested':
      return 'Revision Needed';
    default:
      return status;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'approved':
      return 'text-green-600 bg-green-50 dark:bg-green-950/30';
    case 'pending':
      return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30';
    case 'rejected':
      return 'text-red-600 bg-red-50 dark:bg-red-950/30';
    case 'revision_requested':
      return 'text-orange-600 bg-orange-50 dark:bg-orange-950/30';
    default:
      return 'text-muted-foreground bg-muted';
  }
};

export const KYCStatusPage = ({ onStartVerification, onResubmitDocument }: KYCStatusPageProps) => {
  const navigate = useNavigate();
  const { submission, loading, refetch } = useKYCDocuments();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const overallStatus = submission?.overallStatus || 'none';

  const getOverallStatusDisplay = () => {
    switch (overallStatus) {
      case 'approved':
        return {
          icon: <CheckCircle2 className="h-16 w-16 text-green-500" />,
          title: 'Identity Verified',
          description: 'Your identity has been successfully verified. You can now access all features.',
          bgClass: 'bg-green-500/10'
        };
      case 'pending':
        return {
          icon: <Clock className="h-16 w-16 text-yellow-500" />,
          title: 'Verification In Progress',
          description: 'Your documents are being reviewed. This usually takes 1-2 business days.',
          bgClass: 'bg-yellow-500/10'
        };
      case 'rejected':
        return {
          icon: <XCircle className="h-16 w-16 text-red-500" />,
          title: 'Verification Rejected',
          description: 'Unfortunately, we could not verify your identity. Please review the issues below and resubmit.',
          bgClass: 'bg-red-500/10'
        };
      case 'revision_requested':
        return {
          icon: <AlertTriangle className="h-16 w-16 text-orange-500" />,
          title: 'Revision Required',
          description: 'Some of your documents need to be resubmitted. Please review the notes below.',
          bgClass: 'bg-orange-500/10'
        };
      case 'partial':
        return {
          icon: <AlertTriangle className="h-16 w-16 text-orange-500" />,
          title: 'Incomplete Submission',
          description: 'Some required documents are missing. Please complete your verification.',
          bgClass: 'bg-orange-500/10'
        };
      default:
        return {
          icon: <FileText className="h-16 w-16 text-muted-foreground" />,
          title: 'Not Started',
          description: 'You haven\'t started the identity verification process yet.',
          bgClass: 'bg-muted'
        };
    }
  };

  const statusDisplay = getOverallStatusDisplay();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-background flex flex-col"
    >
      {/* Header */}
      <div className="relative flex items-center justify-center py-4 px-4 border-b">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate('/profile')}
          className="absolute left-4 h-10 w-10 border-border bg-muted/20 text-foreground hover:bg-muted/40"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-xl font-bold">KYC Verification</h1>
        <button
          onClick={() => refetch()}
          className="absolute right-4 p-2 rounded-full text-foreground hover:bg-muted transition-colors"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 px-4 py-6">
        {/* Status Hero */}
        <div className={cn("rounded-2xl p-8 flex flex-col items-center text-center mb-6", statusDisplay.bgClass)}>
          {statusDisplay.icon}
          <h2 className="text-2xl font-bold mt-4 mb-2">{statusDisplay.title}</h2>
          <p className="text-muted-foreground max-w-sm">{statusDisplay.description}</p>
        </div>

        {/* Documents List */}
        {submission && submission.documents.length > 0 && (
          <div className="space-y-3 mb-6">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Submitted Documents
            </h3>
            {submission.documents.map((doc) => (
              <DocumentStatusCard 
                key={doc.id} 
                document={doc} 
                onResubmit={onResubmitDocument}
              />
            ))}
          </div>
        )}

        {/* Missing Documents */}
        {submission && submission.missingDocuments.length > 0 && (
          <div className="space-y-3 mb-6">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Missing Documents
            </h3>
            {submission.missingDocuments.map((docType) => (
              <div 
                key={docType}
                className="flex items-center justify-between p-4 bg-muted/50 rounded-xl border border-dashed"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{DOCUMENT_LABELS[docType] || docType}</span>
                </div>
                <span className="text-sm text-muted-foreground">Not submitted</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="p-4 border-t">
        {overallStatus === 'none' || overallStatus === 'partial' ? (
          <Button 
            size="lg" 
            className="w-full h-14 text-lg font-semibold"
            onClick={onStartVerification}
          >
            {overallStatus === 'partial' ? 'Complete Verification' : 'Start Verification'}
          </Button>
        ) : overallStatus === 'rejected' || overallStatus === 'revision_requested' ? (
          <Button 
            size="lg" 
            className="w-full h-14 text-lg font-semibold"
            onClick={onStartVerification}
          >
            Resubmit Documents
          </Button>
        ) : overallStatus === 'approved' ? (
          <Button 
            size="lg" 
            variant="outline"
            className="w-full h-14 text-lg font-semibold"
            onClick={() => navigate('/profile')}
          >
            Back to Profile
          </Button>
        ) : null}
      </div>
    </motion.div>
  );
};

interface DocumentStatusCardProps {
  document: KYCDocument;
  onResubmit?: (docType: string) => void;
}

const DocumentStatusCard = ({ document, onResubmit }: DocumentStatusCardProps) => {
  const needsAction = document.status === 'rejected' || document.status === 'revision_requested';
  
  return (
    <div className={cn(
      "p-4 rounded-xl border transition-colors",
      needsAction ? "border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20" : "border-border bg-card"
    )}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 flex-1">
          {getStatusIcon(document.status)}
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate">
              {DOCUMENT_LABELS[document.document_type] || document.document_type}
            </div>
            <div className="text-sm text-muted-foreground">
              Submitted {format(new Date(document.created_at), 'MMM d, yyyy')}
            </div>
          </div>
        </div>
        <span className={cn(
          "px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap",
          getStatusColor(document.status)
        )}>
          {getStatusLabel(document.status)}
        </span>
      </div>
      
      {/* Show rejection reason or revision notes */}
      {(document.rejection_reason || document.revision_notes) && (
        <div className="mt-3 p-3 rounded-lg bg-background border text-sm">
          <div className="font-medium text-foreground mb-1">
            {document.status === 'rejected' ? 'Rejection Reason:' : 'Revision Notes:'}
          </div>
          <p className="text-muted-foreground">
            {document.rejection_reason || document.revision_notes}
          </p>
        </div>
      )}
      
      {needsAction && onResubmit && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3 w-full"
          onClick={() => onResubmit(document.document_type)}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Resubmit This Document
        </Button>
      )}
    </div>
  );
};

export default KYCStatusPage;
