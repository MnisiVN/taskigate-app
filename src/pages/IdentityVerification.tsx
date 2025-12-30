import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, 
  Upload, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Camera, 
  FileText, 
  Home,
  ChevronRight,
  AlertCircle,
  Loader2,
  X,
  Image as ImageIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DocumentUpload {
  file: File | null;
  preview: string | null;
  status: 'empty' | 'selected' | 'uploading' | 'uploaded' | 'error';
}

interface DocumentSection {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  documentTypes: string[];
  required: boolean;
}

const DOCUMENT_SECTIONS: DocumentSection[] = [
  {
    id: 'id_front',
    title: 'ID Document (Front)',
    description: 'Upload the front of your ID card, passport, or driver\'s license',
    icon: FileText,
    documentTypes: ['id_front'],
    required: true,
  },
  {
    id: 'id_back',
    title: 'ID Document (Back)',
    description: 'Upload the back of your ID card or driver\'s license',
    icon: FileText,
    documentTypes: ['id_back'],
    required: true,
  },
  {
    id: 'selfie',
    title: 'Selfie with ID',
    description: 'Take a selfie while holding your ID document next to your face',
    icon: Camera,
    documentTypes: ['selfie'],
    required: true,
  },
  {
    id: 'proof_of_address',
    title: 'Proof of Address',
    description: 'Upload a utility bill, bank statement, or official letter (not older than 3 months)',
    icon: Home,
    documentTypes: ['proof_of_address'],
    required: true,
  },
];

const KYCVerification = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState<Record<string, DocumentUpload>>({});
  const [existingDocs, setExistingDocs] = useState<Record<string, { status: string; file_path: string }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize document states
  useEffect(() => {
    const initialDocs: Record<string, DocumentUpload> = {};
    DOCUMENT_SECTIONS.forEach(section => {
      initialDocs[section.id] = { file: null, preview: null, status: 'empty' };
    });
    setDocuments(initialDocs);
  }, []);

  // Load existing documents
  useEffect(() => {
    const loadExistingDocs = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('kyc_documents')
          .select('document_type, status, file_path')
          .eq('user_id', user.id);

        if (error) throw error;

        const docsMap: Record<string, { status: string; file_path: string }> = {};
        data?.forEach(doc => {
          docsMap[doc.document_type] = { status: doc.status, file_path: doc.file_path };
        });
        setExistingDocs(docsMap);

        // Find first incomplete step
        const firstIncomplete = DOCUMENT_SECTIONS.findIndex(
          section => !docsMap[section.id] || docsMap[section.id].status === 'rejected'
        );
        setCurrentStep(firstIncomplete === -1 ? DOCUMENT_SECTIONS.length : firstIncomplete);
      } catch (error) {
        console.error('Error loading KYC documents:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadExistingDocs();
  }, [user?.id]);

  const handleFileSelect = (sectionId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setDocuments(prev => ({
        ...prev,
        [sectionId]: {
          file,
          preview: e.target?.result as string,
          status: 'selected'
        }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = (sectionId: string) => {
    setDocuments(prev => ({
      ...prev,
      [sectionId]: { file: null, preview: null, status: 'empty' }
    }));
  };

  const uploadDocument = async (sectionId: string, file: File) => {
    if (!user?.id) return false;

    setDocuments(prev => ({
      ...prev,
      [sectionId]: { ...prev[sectionId], status: 'uploading' }
    }));

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${sectionId}_${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('kyc-documents')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Check if document already exists for this type
      const { data: existingDoc } = await supabase
        .from('kyc_documents')
        .select('id')
        .eq('user_id', user.id)
        .eq('document_type', sectionId)
        .single();

      if (existingDoc) {
        // Update existing
        const { error: updateError } = await supabase
          .from('kyc_documents')
          .update({
            file_path: filePath,
            file_name: file.name,
            status: 'pending',
            updated_at: new Date().toISOString()
          })
          .eq('id', existingDoc.id);

        if (updateError) throw updateError;
      } else {
        // Insert new
        const { error: insertError } = await supabase
          .from('kyc_documents')
          .insert({
            user_id: user.id,
            document_type: sectionId,
            file_path: filePath,
            file_name: file.name,
            status: 'pending'
          });

        if (insertError) throw insertError;
      }

      setDocuments(prev => ({
        ...prev,
        [sectionId]: { ...prev[sectionId], status: 'uploaded' }
      }));

      setExistingDocs(prev => ({
        ...prev,
        [sectionId]: { status: 'pending', file_path: filePath }
      }));

      return true;
    } catch (error) {
      console.error('Error uploading document:', error);
      setDocuments(prev => ({
        ...prev,
        [sectionId]: { ...prev[sectionId], status: 'error' }
      }));
      return false;
    }
  };

  const handleUploadAndContinue = async () => {
    const section = DOCUMENT_SECTIONS[currentStep];
    if (!section) return;

    const doc = documents[section.id];
    if (!doc?.file) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    const success = await uploadDocument(section.id, doc.file);
    setIsSubmitting(false);

    if (success) {
      toast({
        title: "Document uploaded",
        description: "Your document has been submitted for verification"
      });
      
      if (currentStep < DOCUMENT_SECTIONS.length - 1) {
        setCurrentStep(currentStep + 1);
      }
    } else {
      toast({
        title: "Upload failed",
        description: "There was an error uploading your document. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleSubmitAll = async () => {
    if (!user?.id) return;

    // Update profile to pending KYC
    const { error } = await supabase
      .from('profiles')
      .update({ kyc_status: 'pending' })
      .eq('user_id', user.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to submit verification. Please try again.",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Verification Submitted",
      description: "Your documents are being reviewed. This usually takes 1-2 business days."
    });
  };

  const getStatusBadge = (sectionId: string) => {
    const existing = existingDocs[sectionId];
    if (!existing) return null;

    switch (existing.status) {
      case 'approved':
        return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20"><Clock className="w-3 h-3 mr-1" /> Pending Review</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20"><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>;
      case 'revision_requested':
        return <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/20"><AlertCircle className="w-3 h-3 mr-1" /> Revision Needed</Badge>;
      default:
        return null;
    }
  };

  const completedCount = DOCUMENT_SECTIONS.filter(
    section => existingDocs[section.id] && existingDocs[section.id].status !== 'rejected'
  ).length;

  const progressPercent = (completedCount / DOCUMENT_SECTIONS.length) * 100;

  const allApproved = DOCUMENT_SECTIONS.every(
    section => existingDocs[section.id]?.status === 'approved'
  );

  const allSubmitted = DOCUMENT_SECTIONS.every(
    section => existingDocs[section.id] && existingDocs[section.id].status !== 'rejected'
  );

  if (isLoading) {
    return (
      <>
        <SidebarNav />
        <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <BottomNav />
      </>
    );
  }

  return (
    <>
      <SidebarNav />
      <div className="min-h-screen bg-background pb-20 lg:pb-6 lg:pl-64">
        <div className="max-w-2xl mx-auto px-4 py-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Identity Verification</h1>
                <p className="text-muted-foreground text-sm">
                  Complete your KYC to unlock all features
                </p>
              </div>
            </div>
          </div>

          {/* Overall Status */}
          {profile?.kyc_status === 'verified' ? (
            <Card className="mb-6 border-emerald-500/30 bg-emerald-500/5">
              <CardContent className="py-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/10 rounded-full">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">Fully Verified</h2>
                    <p className="text-sm text-muted-foreground">Your identity has been verified. You have full access to all features.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : profile?.kyc_status === 'pending' ? (
            <Card className="mb-6 border-amber-500/30 bg-amber-500/5">
              <CardContent className="py-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-500/10 rounded-full">
                    <Clock className="h-8 w-8 text-amber-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-amber-600 dark:text-amber-400">Verification in Progress</h2>
                    <p className="text-sm text-muted-foreground">Your documents are being reviewed. This usually takes 1-2 business days.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="mb-6">
              <CardContent className="py-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Verification Progress</span>
                  <span className="text-sm text-muted-foreground">{completedCount} of {DOCUMENT_SECTIONS.length} completed</span>
                </div>
                <Progress value={progressPercent} className="h-2" />
              </CardContent>
            </Card>
          )}

          {/* Document Sections - Stepper Style */}
          <div className="space-y-3">
            {DOCUMENT_SECTIONS.map((section, index) => {
              const Icon = section.icon;
              const isCompleted = existingDocs[section.id] && existingDocs[section.id].status !== 'rejected';
              const isActive = index === currentStep && !allApproved;
              const doc = documents[section.id];

              return (
                <Card 
                  key={section.id} 
                  className={cn(
                    "transition-all duration-200",
                    isActive && "ring-2 ring-primary shadow-lg",
                    isCompleted && !isActive && "opacity-80"
                  )}
                >
                  <CardHeader 
                    className="cursor-pointer" 
                    onClick={() => !allApproved && setCurrentStep(index)}
                  >
                    <div className="flex items-center gap-4">
                      {/* Step Number */}
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                        isCompleted 
                          ? "bg-emerald-500 text-white" 
                          : isActive 
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                      )}>
                        {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : index + 1}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">{section.title}</CardTitle>
                          {getStatusBadge(section.id)}
                        </div>
                        <CardDescription className="text-sm mt-0.5">
                          {section.description}
                        </CardDescription>
                      </div>

                      <ChevronRight className={cn(
                        "h-5 w-5 text-muted-foreground transition-transform",
                        isActive && "rotate-90"
                      )} />
                    </div>
                  </CardHeader>

                  {/* Expanded Content */}
                  {isActive && (
                    <CardContent className="pt-0 pb-6">
                      <div className="pl-14">
                        {/* Upload Area */}
                        {doc?.preview ? (
                          <div className="relative">
                            <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border-2 border-dashed border-border">
                              <img 
                                src={doc.preview} 
                                alt="Preview" 
                                className="w-full h-full object-contain"
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveFile(section.id);
                                }}
                                className="absolute top-2 right-2 p-1.5 bg-background/80 hover:bg-background rounded-full shadow"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            <Button 
                              className="w-full mt-4"
                              onClick={handleUploadAndContinue}
                              disabled={isSubmitting || doc.status === 'uploading'}
                            >
                              {isSubmitting || doc.status === 'uploading' ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="h-4 w-4 mr-2" />
                                  Upload & Continue
                                </>
                              )}
                            </Button>
                          </div>
                        ) : (
                          <label className="block">
                            <div className="relative aspect-video bg-muted/50 rounded-lg border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/80 transition-colors cursor-pointer flex flex-col items-center justify-center gap-3">
                              <div className="p-4 bg-background rounded-full shadow-sm">
                                <Icon className="h-8 w-8 text-muted-foreground" />
                              </div>
                              <div className="text-center">
                                <p className="font-medium text-sm">Click to upload</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  PNG, JPG or PDF up to 10MB
                                </p>
                              </div>
                              <input
                                type="file"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                accept="image/*,.pdf"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFileSelect(section.id, file);
                                }}
                              />
                            </div>
                          </label>
                        )}

                        {/* Tips */}
                        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                          <p className="text-xs text-muted-foreground">
                            <strong className="text-foreground">Tips:</strong>
                            {section.id === 'selfie' 
                              ? " Ensure good lighting and hold your ID clearly next to your face. Both your face and ID should be fully visible."
                              : section.id === 'proof_of_address'
                              ? " Document must show your full name, address, and be dated within the last 3 months."
                              : " Ensure all text is clearly visible and the entire document is in frame."}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Submit All Button */}
          {allSubmitted && !allApproved && profile?.kyc_status !== 'pending' && (
            <Card className="mt-6">
              <CardContent className="py-6">
                <div className="text-center">
                  <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-semibold mb-1">All Documents Uploaded</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    You've uploaded all required documents. Submit for verification to complete the process.
                  </p>
                  <Button onClick={handleSubmitAll} size="lg" className="w-full sm:w-auto">
                    <Shield className="h-4 w-4 mr-2" />
                    Submit for Verification
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      <BottomNav />
    </>
  );
};

export default KYCVerification;
