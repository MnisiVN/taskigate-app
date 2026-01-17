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
    <div className="space-y-1">
      {/* Images - WhatsApp style, clean without labels */}
      {images.length > 0 && (
        <div className={`grid gap-1 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {images.map((att, idx) => {
            if (!isSafeImageUrl(att.url)) {
              return (
                <div key={idx} className="relative rounded-lg overflow-hidden bg-destructive/10 aspect-video flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
              );
            }
            return (
              <a
                key={idx}
                href={isSafeUrl(att.url) ? att.url : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="relative rounded-lg overflow-hidden bg-muted block"
              >
                <img
                  src={att.url}
                  alt=""
                  className="w-full h-auto max-h-56 object-cover"
                />
              </a>
            );
          })}
        </div>
      )}

      {/* Documents - compact, no labels */}
      {documents.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {documents.map((att, idx) => {
            if (!isSafeUrl(att.url)) {
              return (
                <div key={`doc-${idx}`} className="flex items-center gap-1.5 p-2 rounded-lg bg-destructive/10">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                </div>
              );
            }
            const FileIcon = getFileIcon(att.url);
            return (
              <a
                key={`doc-${idx}`}
                href={att.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 rounded-lg bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 transition-colors"
              >
                <FileIcon className="h-4 w-4 shrink-0" />
                <Download className="h-3 w-3 shrink-0 opacity-60" />
              </a>
            );
          })}
        </div>
      )}

      {/* Locations - compact map preview */}
      {locations.map((att, idx) => {
        const { lat, lng, address } = att.metadata || {};
        const mapUrl = `https://maps.google.com/?q=${lat},${lng}`;
        const zoom = 14;
        const staticMapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=${zoom}&size=400x200&markers=${lat},${lng},red`;
        
        return (
          <a
            key={`loc-${idx}`}
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg overflow-hidden"
          >
            <div className="relative w-full h-28">
              <img 
                src={staticMapUrl} 
                alt="Location" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="100"%3E%3Crect fill="%23e5e7eb" width="200" height="100"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%236b7280" font-family="system-ui" font-size="12"%3EMap%3C/text%3E%3C/svg%3E';
                }}
              />
              <div className="absolute bottom-1 left-1 flex items-center gap-1 text-white text-[10px] bg-black/50 rounded px-1.5 py-0.5">
                <MapPin className="h-3 w-3" />
                <span className="truncate max-w-[120px]">{address || 'Location'}</span>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
};
