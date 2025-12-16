import { useState, useRef, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  placeholderSrc?: string; // Low-quality placeholder image
  blurHash?: string; // BlurHash string for placeholder
  placeholderColor?: string;
  className?: string;
  containerClassName?: string;
  aspectRatio?: "square" | "video" | "wide" | "auto";
  priority?: boolean; // Skip lazy loading for above-fold images
}

// Generate a simple gradient placeholder based on image URL hash
const generatePlaceholderGradient = (src: string): string => {
  const hash = src.split('').reduce((acc, char) => {
    return char.charCodeAt(0) + ((acc << 5) - acc);
  }, 0);
  
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 40) % 360;
  
  return `linear-gradient(135deg, hsl(${hue1}, 30%, 85%), hsl(${hue2}, 30%, 90%))`;
};

export const LazyImage = ({
  src,
  alt,
  placeholderSrc,
  blurHash,
  placeholderColor = "bg-muted",
  className,
  containerClassName,
  aspectRatio = "auto",
  priority = false,
  ...props
}: LazyImageProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const [hasError, setHasError] = useState(false);
  const [showPlaceholderImage, setShowPlaceholderImage] = useState(!!placeholderSrc);
  const imgRef = useRef<HTMLDivElement>(null);

  // Memoize placeholder gradient
  const placeholderGradient = useMemo(() => generatePlaceholderGradient(src || ''), [src]);

  const aspectRatioClass = {
    square: "aspect-square",
    video: "aspect-video",
    wide: "aspect-[16/9]",
    auto: "",
  }[aspectRatio];

  useEffect(() => {
    if (priority || !imgRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "100px", // Start loading 100px before entering viewport
        threshold: 0,
      }
    );

    observer.observe(imgRef.current);

    return () => observer.disconnect();
  }, [priority]);

  const handleLoad = () => {
    setIsLoaded(true);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoaded(true);
  };

  const handlePlaceholderLoad = () => {
    setShowPlaceholderImage(true);
  };

  return (
    <div
      ref={imgRef}
      className={cn(
        "relative overflow-hidden",
        aspectRatioClass,
        containerClassName
      )}
    >
      {/* Background gradient placeholder */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700",
          isLoaded ? "opacity-0" : "opacity-100"
        )}
        style={{ background: placeholderGradient }}
      />

      {/* Low-quality placeholder image with blur */}
      {placeholderSrc && !isLoaded && (
        <img
          src={placeholderSrc}
          alt=""
          aria-hidden="true"
          onLoad={handlePlaceholderLoad}
          className={cn(
            "absolute inset-0 w-full h-full object-cover blur-xl scale-110 transition-opacity duration-300",
            showPlaceholderImage ? "opacity-100" : "opacity-0"
          )}
        />
      )}

      {/* Shimmer overlay */}
      {!isLoaded && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>
      )}

      {/* Actual image */}
      {isInView && (
        <img
          src={hasError ? "/placeholder.svg" : src}
          alt={alt}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            "w-full h-full object-cover transition-all duration-700 ease-out",
            isLoaded 
              ? "opacity-100 blur-0 scale-100" 
              : "opacity-0 blur-md scale-105",
            className
          )}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          {...props}
        />
      )}
    </div>
  );
};

// Lazy Avatar Component
interface LazyAvatarProps {
  src?: string | null;
  alt: string;
  fallback?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  priority?: boolean;
}

const sizeClasses = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
};

export const LazyAvatar = ({
  src,
  alt,
  fallback,
  size = "md",
  className,
  priority = false,
}: LazyAvatarProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const [hasError, setHasError] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  // Generate initials from alt text
  const initials = useMemo(() => {
    if (fallback) return fallback;
    return alt
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [alt, fallback]);

  // Generate a consistent color based on the name
  const bgColor = useMemo(() => {
    const hash = alt.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    const hue = Math.abs(hash % 360);
    return `hsl(${hue}, 45%, 65%)`;
  }, [alt]);

  useEffect(() => {
    if (priority || !avatarRef.current || !src) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "50px",
        threshold: 0,
      }
    );

    observer.observe(avatarRef.current);

    return () => observer.disconnect();
  }, [priority, src]);

  const handleLoad = () => setIsLoaded(true);
  const handleError = () => {
    setHasError(true);
    setIsLoaded(true);
  };

  const showFallback = !src || hasError;

  return (
    <div
      ref={avatarRef}
      className={cn(
        "relative rounded-full overflow-hidden flex-shrink-0",
        sizeClasses[size],
        className
      )}
      style={{ backgroundColor: showFallback ? bgColor : undefined }}
    >
      {/* Fallback with initials */}
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center font-medium text-white transition-opacity duration-300",
          !showFallback && isLoaded ? "opacity-0" : "opacity-100"
        )}
        style={{ backgroundColor: bgColor }}
      >
        {initials}
      </div>

      {/* Shimmer while loading */}
      {src && !isLoaded && !hasError && (
        <div className="absolute inset-0 overflow-hidden rounded-full">
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/30 to-transparent" />
        </div>
      )}

      {/* Actual avatar image */}
      {src && isInView && !hasError && (
        <img
          src={src}
          alt={alt}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            "absolute inset-0 w-full h-full object-cover transition-all duration-500",
            isLoaded ? "opacity-100 blur-0" : "opacity-0 blur-sm"
          )}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
      )}
    </div>
  );
};

// Task Photo component optimized for task cards
interface TaskPhotoProps {
  src?: string | null;
  alt: string;
  categorySlug?: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
}

export const TaskPhoto = ({
  src,
  alt,
  categorySlug,
  className,
  containerClassName,
  priority = false,
}: TaskPhotoProps) => {
  // Import category images dynamically would be complex, so we'll use the lazy image
  // with a generated placeholder instead
  
  if (!src) {
    // Return a gradient placeholder for tasks without images
    const placeholderGradient = generatePlaceholderGradient(categorySlug || alt);
    return (
      <div 
        className={cn("flex items-center justify-center", containerClassName)}
        style={{ background: placeholderGradient }}
      >
        <span className="text-muted-foreground/50 text-xs">No image</span>
      </div>
    );
  }

  return (
    <LazyImage
      src={src}
      alt={alt}
      className={className}
      containerClassName={containerClassName}
      priority={priority}
      aspectRatio="auto"
    />
  );
};
