import { useRef, useState, useCallback, useEffect } from 'react';

interface Point {
  x: number;
  y: number;
}

interface DocumentBounds {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
  confidence: number;
}

interface UseDocumentScannerOptions {
  enabled?: boolean;
  targetAspectRatio?: number; // e.g., 1.586 for credit cards (85.6mm × 53.98mm)
}

interface UseDocumentScannerReturn {
  documentBounds: DocumentBounds | null;
  isDocumentDetected: boolean;
  detectDocument: (video: HTMLVideoElement) => DocumentBounds | null;
  cropToDocument: (
    sourceCanvas: HTMLCanvasElement,
    bounds: DocumentBounds,
    outputWidth?: number
  ) => HTMLCanvasElement | null;
}

// Sobel edge detection kernels
const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

// Convert image data to grayscale
const toGrayscale = (data: Uint8ClampedArray, width: number, height: number): number[] => {
  const gray: number[] = new Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return gray;
};

// Apply Gaussian blur
const gaussianBlur = (gray: number[], width: number, height: number): number[] => {
  const kernel = [1, 2, 1, 2, 4, 2, 1, 2, 1];
  const kernelSum = 16;
  const result: number[] = new Array(width * height).fill(0);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sum = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kIdx = (ky + 1) * 3 + (kx + 1);
          sum += gray[idx] * kernel[kIdx];
        }
      }
      result[y * width + x] = sum / kernelSum;
    }
  }
  return result;
};

// Apply Sobel edge detection
const sobelEdgeDetection = (gray: number[], width: number, height: number): number[] => {
  const edges: number[] = new Array(width * height).fill(0);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kIdx = (ky + 1) * 3 + (kx + 1);
          gx += gray[idx] * SOBEL_X[kIdx];
          gy += gray[idx] * SOBEL_Y[kIdx];
        }
      }

      edges[y * width + x] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  return edges;
};

// Non-maximum suppression and thresholding
const thresholdEdges = (edges: number[], width: number, height: number, threshold: number): boolean[] => {
  const binary: boolean[] = new Array(width * height).fill(false);
  
  // Find max for adaptive thresholding
  let maxEdge = 0;
  for (const e of edges) {
    if (e > maxEdge) maxEdge = e;
  }
  
  const adaptiveThreshold = maxEdge * threshold;
  
  for (let i = 0; i < edges.length; i++) {
    binary[i] = edges[i] > adaptiveThreshold;
  }
  return binary;
};

// Find lines using Hough transform (simplified)
interface Line {
  rho: number;
  theta: number;
  votes: number;
}

const houghLines = (
  binary: boolean[],
  width: number,
  height: number,
  thetaStep: number = 1,
  rhoStep: number = 1
): Line[] => {
  const diag = Math.sqrt(width * width + height * height);
  const maxRho = Math.ceil(diag);
  const thetaCount = Math.ceil(180 / thetaStep);
  const rhoCount = maxRho * 2;

  // Accumulator
  const acc: number[][] = Array.from({ length: thetaCount }, () =>
    new Array(rhoCount).fill(0)
  );

  // Precompute sin/cos
  const sinTable: number[] = [];
  const cosTable: number[] = [];
  for (let t = 0; t < thetaCount; t++) {
    const theta = (t * thetaStep * Math.PI) / 180;
    sinTable.push(Math.sin(theta));
    cosTable.push(Math.cos(theta));
  }

  // Vote
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!binary[y * width + x]) continue;

      for (let t = 0; t < thetaCount; t++) {
        const rho = x * cosTable[t] + y * sinTable[t];
        const rhoIdx = Math.round(rho + maxRho);
        if (rhoIdx >= 0 && rhoIdx < rhoCount) {
          acc[t][rhoIdx]++;
        }
      }
    }
  }

  // Extract peaks
  const lines: Line[] = [];
  const minVotes = Math.min(width, height) * 0.15;

  for (let t = 0; t < thetaCount; t++) {
    for (let r = 0; r < rhoCount; r++) {
      if (acc[t][r] > minVotes) {
        lines.push({
          theta: (t * thetaStep * Math.PI) / 180,
          rho: r - maxRho,
          votes: acc[t][r]
        });
      }
    }
  }

  // Sort by votes and take top lines
  lines.sort((a, b) => b.votes - a.votes);
  return lines.slice(0, 20);
};

// Find intersection of two lines
const lineIntersection = (l1: Line, l2: Line): Point | null => {
  const a1 = Math.cos(l1.theta);
  const b1 = Math.sin(l1.theta);
  const a2 = Math.cos(l2.theta);
  const b2 = Math.sin(l2.theta);

  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 0.001) return null;

  const x = (b2 * l1.rho - b1 * l2.rho) / det;
  const y = (a1 * l2.rho - a2 * l1.rho) / det;

  return { x, y };
};

// Classify lines as horizontal or vertical
const classifyLines = (lines: Line[]): { horizontal: Line[]; vertical: Line[] } => {
  const horizontal: Line[] = [];
  const vertical: Line[] = [];

  for (const line of lines) {
    const angle = (line.theta * 180) / Math.PI;
    // Horizontal: ~0° or ~180°
    // Vertical: ~90°
    if (angle < 30 || angle > 150) {
      horizontal.push(line);
    } else if (angle > 60 && angle < 120) {
      vertical.push(line);
    }
  }

  return { horizontal, vertical };
};

// Find document corners from detected lines
const findDocumentCorners = (
  lines: Line[],
  width: number,
  height: number
): DocumentBounds | null => {
  const { horizontal, vertical } = classifyLines(lines);

  if (horizontal.length < 2 || vertical.length < 2) {
    return null;
  }

  // Take top 2 horizontal and top 2 vertical lines
  const hLines = horizontal.slice(0, 2);
  const vLines = vertical.slice(0, 2);

  // Find intersections
  const corners: Point[] = [];
  for (const h of hLines) {
    for (const v of vLines) {
      const intersection = lineIntersection(h, v);
      if (
        intersection &&
        intersection.x >= 0 &&
        intersection.x < width &&
        intersection.y >= 0 &&
        intersection.y < height
      ) {
        corners.push(intersection);
      }
    }
  }

  if (corners.length !== 4) {
    return null;
  }

  // Sort corners: top-left, top-right, bottom-right, bottom-left
  const center = {
    x: corners.reduce((sum, c) => sum + c.x, 0) / 4,
    y: corners.reduce((sum, c) => sum + c.y, 0) / 4
  };

  const sortedCorners = corners.sort((a, b) => {
    const angleA = Math.atan2(a.y - center.y, a.x - center.x);
    const angleB = Math.atan2(b.y - center.y, b.x - center.x);
    return angleA - angleB;
  });

  // Reorder to start from top-left
  const topLeft = sortedCorners.reduce((best, c) =>
    c.x + c.y < best.x + best.y ? c : best
  );
  const startIdx = sortedCorners.indexOf(topLeft);
  const ordered = [
    ...sortedCorners.slice(startIdx),
    ...sortedCorners.slice(0, startIdx)
  ];

  // Calculate confidence based on how rectangular the shape is
  const w1 = Math.sqrt(
    Math.pow(ordered[1].x - ordered[0].x, 2) +
    Math.pow(ordered[1].y - ordered[0].y, 2)
  );
  const w2 = Math.sqrt(
    Math.pow(ordered[2].x - ordered[3].x, 2) +
    Math.pow(ordered[2].y - ordered[3].y, 2)
  );
  const h1 = Math.sqrt(
    Math.pow(ordered[3].x - ordered[0].x, 2) +
    Math.pow(ordered[3].y - ordered[0].y, 2)
  );
  const h2 = Math.sqrt(
    Math.pow(ordered[2].x - ordered[1].x, 2) +
    Math.pow(ordered[2].y - ordered[1].y, 2)
  );

  const widthRatio = Math.min(w1, w2) / Math.max(w1, w2);
  const heightRatio = Math.min(h1, h2) / Math.max(h1, h2);
  const confidence = widthRatio * heightRatio;

  return {
    topLeft: ordered[0],
    topRight: ordered[1],
    bottomRight: ordered[2],
    bottomLeft: ordered[3],
    confidence
  };
};

// Simple fallback: detect document by finding largest bright rectangle
const detectByContrast = (
  gray: number[],
  width: number,
  height: number
): DocumentBounds | null => {
  // Find average brightness in center vs edges
  const centerStartX = Math.floor(width * 0.2);
  const centerEndX = Math.floor(width * 0.8);
  const centerStartY = Math.floor(height * 0.2);
  const centerEndY = Math.floor(height * 0.8);

  let centerSum = 0;
  let centerCount = 0;
  let edgeSum = 0;
  let edgeCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const val = gray[y * width + x];
      if (
        x >= centerStartX &&
        x < centerEndX &&
        y >= centerStartY &&
        y < centerEndY
      ) {
        centerSum += val;
        centerCount++;
      } else {
        edgeSum += val;
        edgeCount++;
      }
    }
  }

  const centerAvg = centerSum / centerCount;
  const edgeAvg = edgeSum / edgeCount;

  // If center is brighter than edges, assume document is centered
  if (centerAvg > edgeAvg + 20) {
    // Find document boundaries by scanning for brightness transitions
    const threshold = (centerAvg + edgeAvg) / 2;

    let left = width;
    let right = 0;
    let top = height;
    let bottom = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (gray[y * width + x] > threshold) {
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
      }
    }

    // Add padding
    const padX = (right - left) * 0.02;
    const padY = (bottom - top) * 0.02;
    left = Math.max(0, left - padX);
    right = Math.min(width - 1, right + padX);
    top = Math.max(0, top - padY);
    bottom = Math.min(height - 1, bottom + padY);

    if (right - left > width * 0.3 && bottom - top > height * 0.3) {
      return {
        topLeft: { x: left, y: top },
        topRight: { x: right, y: top },
        bottomRight: { x: right, y: bottom },
        bottomLeft: { x: left, y: bottom },
        confidence: 0.5
      };
    }
  }

  return null;
};

export const useDocumentScanner = (
  options: UseDocumentScannerOptions = {}
): UseDocumentScannerReturn => {
  const { enabled = true, targetAspectRatio = 1.586 } = options;
  const [documentBounds, setDocumentBounds] = useState<DocumentBounds | null>(null);
  const processingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize processing canvas
  useEffect(() => {
    if (!processingCanvasRef.current) {
      processingCanvasRef.current = document.createElement('canvas');
    }
  }, []);

  const detectDocument = useCallback(
    (video: HTMLVideoElement): DocumentBounds | null => {
      if (!enabled || !processingCanvasRef.current) return null;

      const canvas = processingCanvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      // Use smaller resolution for faster processing
      const scale = 0.25;
      const w = Math.floor(video.videoWidth * scale);
      const h = Math.floor(video.videoHeight * scale);

      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const gray = toGrayscale(imageData.data, w, h);
      const blurred = gaussianBlur(gray, w, h);
      const edges = sobelEdgeDetection(blurred, w, h);
      const binary = thresholdEdges(edges, w, h, 0.3);

      // Try Hough lines first
      const lines = houghLines(binary, w, h, 2, 2);
      let bounds = findDocumentCorners(lines, w, h);

      // Fallback to contrast-based detection
      if (!bounds || bounds.confidence < 0.6) {
        bounds = detectByContrast(blurred, w, h);
      }

      if (bounds) {
        // Scale bounds back to original resolution
        const scaleFactor = 1 / scale;
        const scaledBounds: DocumentBounds = {
          topLeft: { x: bounds.topLeft.x * scaleFactor, y: bounds.topLeft.y * scaleFactor },
          topRight: { x: bounds.topRight.x * scaleFactor, y: bounds.topRight.y * scaleFactor },
          bottomRight: { x: bounds.bottomRight.x * scaleFactor, y: bounds.bottomRight.y * scaleFactor },
          bottomLeft: { x: bounds.bottomLeft.x * scaleFactor, y: bounds.bottomLeft.y * scaleFactor },
          confidence: bounds.confidence
        };
        setDocumentBounds(scaledBounds);
        return scaledBounds;
      }

      setDocumentBounds(null);
      return null;
    },
    [enabled]
  );

  const cropToDocument = useCallback(
    (
      sourceCanvas: HTMLCanvasElement,
      bounds: DocumentBounds,
      outputWidth: number = 1200
    ): HTMLCanvasElement | null => {
      const ctx = sourceCanvas.getContext('2d');
      if (!ctx) return null;

      // Calculate output dimensions maintaining aspect ratio
      const outputHeight = Math.round(outputWidth / targetAspectRatio);

      const outputCanvas = document.createElement('canvas');
      outputCanvas.width = outputWidth;
      outputCanvas.height = outputHeight;
      const outCtx = outputCanvas.getContext('2d');
      if (!outCtx) return null;

      // Use perspective transform approximation
      // For a proper perspective transform, we'd need more complex math
      // This is a simplified bilinear interpolation
      const srcPoints = [bounds.topLeft, bounds.topRight, bounds.bottomRight, bounds.bottomLeft];
      const dstPoints = [
        { x: 0, y: 0 },
        { x: outputWidth, y: 0 },
        { x: outputWidth, y: outputHeight },
        { x: 0, y: outputHeight }
      ];

      // Simple approach: use canvas transform with average corner positions
      // This works well for nearly rectangular documents
      const srcWidth = (
        Math.sqrt(Math.pow(bounds.topRight.x - bounds.topLeft.x, 2) + Math.pow(bounds.topRight.y - bounds.topLeft.y, 2)) +
        Math.sqrt(Math.pow(bounds.bottomRight.x - bounds.bottomLeft.x, 2) + Math.pow(bounds.bottomRight.y - bounds.bottomLeft.y, 2))
      ) / 2;

      const srcHeight = (
        Math.sqrt(Math.pow(bounds.bottomLeft.x - bounds.topLeft.x, 2) + Math.pow(bounds.bottomLeft.y - bounds.topLeft.y, 2)) +
        Math.sqrt(Math.pow(bounds.bottomRight.x - bounds.topRight.x, 2) + Math.pow(bounds.bottomRight.y - bounds.topRight.y, 2))
      ) / 2;

      // Calculate center and rotation
      const centerX = (bounds.topLeft.x + bounds.topRight.x + bounds.bottomRight.x + bounds.bottomLeft.x) / 4;
      const centerY = (bounds.topLeft.y + bounds.topRight.y + bounds.bottomRight.y + bounds.bottomLeft.y) / 4;
      const angle = Math.atan2(
        bounds.topRight.y - bounds.topLeft.y,
        bounds.topRight.x - bounds.topLeft.x
      );

      // Draw cropped and straightened document
      outCtx.save();
      outCtx.translate(outputWidth / 2, outputHeight / 2);
      outCtx.rotate(-angle);
      outCtx.scale(outputWidth / srcWidth, outputHeight / srcHeight);
      outCtx.translate(-centerX, -centerY);
      outCtx.drawImage(sourceCanvas, 0, 0);
      outCtx.restore();

      return outputCanvas;
    },
    [targetAspectRatio]
  );

  return {
    documentBounds,
    isDocumentDetected: documentBounds !== null && documentBounds.confidence > 0.4,
    detectDocument,
    cropToDocument
  };
};
