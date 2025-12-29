import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Download, Calendar, Shield } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

interface Document {
  id: string;
  type: "kyc" | "task_attachment";
  name: string;
  status?: string;
  created_at: string;
  file_path: string;
  task_title?: string;
}

export const DocumentsTab = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Get KYC documents only
      const { data: kycDocs } = await supabase
        .from("kyc_documents")
        .select("id, file_name, status, created_at, file_path")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      const allDocs: Document[] = kycDocs?.map((doc) => ({
        id: doc.id,
        type: "kyc" as const,
        name: doc.file_name,
        status: doc.status,
        created_at: doc.created_at,
        file_path: doc.file_path,
      })) || [];

      setDocuments(allDocs);
    } catch (error) {
      console.error("Error loading documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const { data } = await supabase.storage.from("kyc-documents").download(doc.file_path);
      
      if (data) {
        const url = URL.createObjectURL(data);
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Error downloading document:", error);
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "approved":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400";
      case "pending":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:text-orange-400";
      case "rejected":
        return "bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400";
      case "revision_requested":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1 space-y-3">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-48" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-9 w-9 rounded-md" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Documents</h2>
        <p className="text-muted-foreground">
          View and manage your verification documents.
        </p>
      </div>

      {documents.length === 0 ? (
        <Card className="p-12 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Documents</h3>
          <p className="text-muted-foreground">
            You don't have any verification documents uploaded yet.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {documents.map((doc) => (
            <Card key={doc.id} className="p-6">
              <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                  <div className="p-3 bg-muted rounded-lg">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold truncate">{doc.name}</h3>
                      {doc.status && (
                        <Badge className={getStatusColor(doc.status)}>
                          {doc.status}
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3 w-3" />
                        <span>{format(parseISO(doc.created_at), "PPP")}</span>
                      </div>
                      <div className="text-xs">
                        Verification Document
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(doc)}
                  className="ml-4"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
