import { FileText, MapPin, Download, ExternalLink, FileSpreadsheet, FileCode, FileArchive, FileImage, File, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSafeUrl, isSafeImageUrl } from "@/lib/urlValidation";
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

const getFileIcon = (url: string) => {
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.match(/\.pdf(\?|$)/)) return FileText;
  if (lowerUrl.match(/\.(xlsx?|csv)(\?|$)/)) return FileSpreadsheet;
  if (lowerUrl.match(/\.(docx?|txt|rtf)(\?|$)/)) return FileCode;
  if (lowerUrl.match(/\.(zip|rar|7z|tar|gz)(\?|$)/)) return FileArchive;
  if (lowerUrl.match(/\.(jpg|jpeg|png|webp|gif|heic|svg)(\?|$)/)) return FileImage;
  
  return File;
};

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
          {images.map((att, idx) => {
            // Validate URL to prevent XSS via javascript: or data: URIs
            if (!isSafeImageUrl(att.url)) {
              return (
                <div key={idx} className="relative rounded-xl overflow-hidden bg-destructive/10 aspect-video flex items-center justify-center border-2 border-destructive/30">
                  <div className="text-center p-2">
                    <AlertTriangle className="h-6 w-6 text-destructive mx-auto mb-1" />
                    <span className="text-xs text-destructive">Invalid attachment</span>
                  </div>
                </div>
              );
            }
            return (
              <a
                key={idx}
                href={isSafeUrl(att.url) ? att.url : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="relative rounded-xl overflow-hidden bg-muted group border-2 border-primary/60"
              >
                <img
                  src={att.url}
                  alt={`Attachment ${idx + 1}`}
                  className="w-full h-auto max-h-64 object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <ExternalLink className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </a>
            );
          })}
        </div>
      )}

      {/* Documents */}
      {documents.map((att, idx) => {
        // Validate URL to prevent XSS
        if (!isSafeUrl(att.url)) {
          return (
            <div
              key={`doc-${idx}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20"
            >
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
              <span className="text-sm text-destructive">Invalid document link</span>
            </div>
          );
        }
        const fileName = att.url.split('/').pop()?.split('?')[0] || 'Document';
        const FileIcon = getFileIcon(att.url);
        return (
          <a
            key={`doc-${idx}`}
            href={att.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border hover:bg-muted transition-colors"
          >
            <FileIcon className="h-5 w-5 text-muted-foreground shrink-0" />
            <span className="text-sm flex-1 truncate">{fileName}</span>
            <Download className="h-4 w-4 text-muted-foreground shrink-0" />
          </a>
        );
      })}

      {/* Locations */}
      {locations.map((att, idx) => {
        const { lat, lng, address } = att.metadata || {};
        const mapUrl = `https://maps.google.com/?q=${lat},${lng}`;
        // Using OpenStreetMap tiles - no API key required
        const zoom = 14;
        const staticMapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=${zoom}&size=600x300&markers=${lat},${lng},red`;
        
        return (
          <a
            key={`loc-${idx}`}
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg overflow-hidden bg-muted/50 border border-border hover:bg-muted transition-colors"
          >
            <div className="relative w-full h-32">
              <img 
                src={staticMapUrl} 
                alt="Location map" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback to a simple placeholder if image fails to load
                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="150"%3E%3Crect fill="%23e5e7eb" width="300" height="150"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%236b7280" font-family="system-ui" font-size="14"%3EMap unavailable%3C/text%3E%3C/svg%3E';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-2 left-2 right-2">
                <div className="flex items-center gap-2 text-white">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">
                      {address || `${lat?.toFixed(6)}, ${lng?.toFixed(6)}`}
                    </div>
                  </div>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </div>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
};
