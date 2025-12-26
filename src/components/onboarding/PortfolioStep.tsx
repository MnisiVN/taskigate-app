import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Upload, X, Image as ImageIcon, AlertTriangle } from "lucide-react";
import { isSafeImageUrl } from "@/lib/urlValidation";

interface PortfolioItem {
  id: string;
  image_url: string;
  title: string | null;
  description: string | null;
}

interface PortfolioStepProps {
  userId: string;
  onComplete: () => void;
  onSkip: () => void;
}

export default function PortfolioStep({ userId, onComplete, onSkip }: PortfolioStepProps) {
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newItem, setNewItem] = useState({ title: "", description: "" });
  const { toast } = useToast();

  useEffect(() => {
    fetchPortfolio();
  }, [userId]);

  const fetchPortfolio = async () => {
    try {
      const { data, error } = await supabase
        .from("tasker_portfolio")
        .select("*")
        .eq("tasker_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPortfolio(data || []);
    } catch (error) {
      console.error("Error fetching portfolio:", error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        variant: "destructive",
        title: "Invalid File",
        description: "Please upload an image file.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "File Too Large",
        description: "Please upload an image smaller than 5MB.",
      });
      return;
    }

    try {
      setUploading(true);

      const fileExt = file.name.split(".").pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;

      const { error: uploadError, data } = await supabase.storage
        .from("bid-attachments")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("bid-attachments")
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase.from("tasker_portfolio").insert({
        tasker_id: userId,
        image_url: urlData.publicUrl,
        title: newItem.title || null,
        description: newItem.description || null,
      });

      if (insertError) throw insertError;

      toast({
        title: "Image Uploaded",
        description: "Portfolio item added successfully.",
      });

      setNewItem({ title: "", description: "" });
      fetchPortfolio();
    } catch (error) {
      console.error("Error uploading:", error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "Failed to upload image. Please try again.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, imageUrl: string) => {
    try {
      const { error } = await supabase.from("tasker_portfolio").delete().eq("id", id);

      if (error) throw error;

      // Try to delete from storage (optional cleanup)
      const fileName = imageUrl.split("/").slice(-2).join("/");
      await supabase.storage.from("bid-attachments").remove([fileName]);

      toast({
        title: "Deleted",
        description: "Portfolio item removed.",
      });

      fetchPortfolio();
    } catch (error) {
      console.error("Error deleting:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete item.",
      });
    }
  };

  const handleContinue = () => {
    if (portfolio.length === 0) {
      toast({
        title: "No Portfolio Items",
        description: "Consider adding at least one portfolio item to showcase your work.",
        variant: "default",
      });
    }
    onComplete();
  };

  return (
    <div className="space-y-6">
      <div className="border-2 border-dashed border-border rounded-lg p-6 space-y-4">
        <div className="text-center">
          <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
          <h3 className="font-medium mb-1">Add Portfolio Image</h3>
          <p className="text-sm text-muted-foreground">
            Upload images of your previous work (max 5MB)
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <Label htmlFor="portfolio-title">Title (optional)</Label>
            <Input
              id="portfolio-title"
              placeholder="e.g., Kitchen Renovation"
              value={newItem.title}
              onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="portfolio-description">Description (optional)</Label>
            <Textarea
              id="portfolio-description"
              placeholder="Brief description of this work..."
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              rows={3}
            />
          </div>

          <div>
            <Input
              id="portfolio-upload"
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
            <Button
              onClick={() => document.getElementById("portfolio-upload")?.click()}
              disabled={uploading}
              variant="outline"
              className="w-full"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Choose Image
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {portfolio.length > 0 && (
        <div>
          <h3 className="font-medium mb-3">Your Portfolio ({portfolio.length})</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {portfolio.map((item) => (
              <div key={item.id} className="relative group rounded-lg overflow-hidden border border-border">
                {isSafeImageUrl(item.image_url) ? (
                  <img
                    src={item.image_url}
                    alt={item.title || "Portfolio item"}
                    className="w-full aspect-square object-cover"
                  />
                ) : (
                  <div className="w-full aspect-square bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                  {item.title && (
                    <p className="text-white text-sm font-medium text-center">{item.title}</p>
                  )}
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(item.id, item.image_url)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <Button onClick={handleContinue} disabled={saving}>
          Continue
        </Button>
        <Button variant="ghost" onClick={onSkip} disabled={saving}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}
