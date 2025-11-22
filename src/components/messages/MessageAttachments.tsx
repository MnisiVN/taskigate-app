import { FileText, MapPin, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Attachment {
  url: string;
  type: 'image' | 'document' | 'location';
  metadata?: {
    lat?: number;
    lng?: number;
    address?: string;
  };
}

interface MessageAttachmentsProps {
  attachments: string[];
}

const parseAttachment = (url: string): Attachment => {
  try {
    // Check if it's a location attachment (JSON format)
    if (url.startsWith('{')) {
      const data = JSON.parse(url);
      if (data.type === 'location') {
        return {
          url,
          type: 'location',
          metadata: data
        };
      }
    }
  } catch (e) {
    // Not JSON, treat as file URL
  }

  // Check file extension
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.match(/\.(jpg|jpeg|png|webp|gif|heic)(\?|$)/)) {
    return { url, type: 'image' };
  }
  
  return { url, type: 'document' };
};

export const MessageAttachments = ({ attachments }: MessageAttachmentsProps) => {
  if (!attachments || attachments.length === 0) return null;

  const parsedAttachments = attachments.map(parseAttachment);
  const images = parsedAttachments.filter(a => a.type === 'image');
  const documents = parsedAttachments.filter(a => a.type === 'document');
  const locations = parsedAttachments.filter(a => a.type === 'location');

  return (
    <div className="space-y-2 mt-2">
      {/* Images */}
      {images.length > 0 && (
        <div className={`grid gap-2 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {images.map((att, idx) => (
            <a
              key={idx}
              href={att.url}
              target="_blank"
              rel="noopener noreferrer"
              className="relative rounded-lg overflow-hidden bg-muted aspect-square group"
            >
              <img
                src={att.url}
                alt={`Attachment ${idx + 1}`}
                className="w-full h-full object-cover transition-transform group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <ExternalLink className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Documents */}
      {documents.map((att, idx) => {
        const fileName = att.url.split('/').pop()?.split('?')[0] || 'Document';
        return (
          <a
            key={`doc-${idx}`}
            href={att.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border hover:bg-muted transition-colors"
          >
            <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
            <span className="text-sm flex-1 truncate">{fileName}</span>
            <Download className="h-4 w-4 text-muted-foreground shrink-0" />
          </a>
        );
      })}

      {/* Locations */}
      {locations.map((att, idx) => {
        const { lat, lng, address } = att.metadata || {};
        const mapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}&zoom=15`;
        
        return (
          <a
            key={`loc-${idx}`}
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border hover:bg-muted transition-colors"
          >
            <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">Location Shared</div>
              <div className="text-xs text-muted-foreground truncate">
                {address || `${lat?.toFixed(6)}, ${lng?.toFixed(6)}`}
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
          </a>
        );
      })}
    </div>
  );
};
