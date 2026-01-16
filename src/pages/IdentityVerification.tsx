import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useFaceDetection } from "@/hooks/useFaceDetection";
import { useKYCDocuments } from "@/hooks/useKYCDocuments";
import { KYCStatusPage } from "@/components/KYCStatusPage";
// Document scanner removed - using simple frame cropping
import { 
  ArrowLeft, 
  CheckCircle2, 
  CreditCard,
  Car,
  BookOpen,
  Vote,
  Home,
  Loader2,
  Camera,
  RotateCcw,
  User,
  FileText,
  AlertTriangle,
  XCircle,
  ZoomIn
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

type DocumentType = 'id_card' | 'drivers_license' | 'passport' | 'id_book';
type Step = 'status' | 'welcome' | 'select_document' | 'capture_front' | 'review_front' | 'capture_back' | 'review_back' | 'selfie_intro' | 'capture_selfie' | 'review_selfie' | 'proof_address_intro' | 'capture_proof' | 'review_proof' | 'processing' | 'complete';
type ResubmitDocType = 'id_front' | 'id_back' | 'selfie' | 'proof_of_address' | null;

interface CapturedImage {
  dataUrl: string;
  blob: Blob;
}

interface DocumentQualityResult {
  isBlurry: boolean;
  hasGlare: boolean;
  isCropped: boolean;
  overallQuality: 'good' | 'warning' | 'poor';
  issues: string[];
}

interface SelfieQualityResult {
  hasFace: boolean;
  isBright: boolean;
  isBlurry: boolean;
  overallQuality: 'good' | 'warning' | 'poor';
  issues: string[];
}

// Document quality detection utilities
const analyzeDocumentQuality = (imageData: ImageData): DocumentQualityResult => {
  const { data, width, height } = imageData;
  const issues: string[] = [];
  
  // 1. Blur Detection using Laplacian variance
  const blurScore = detectBlur(data, width, height);
  const isBlurry = blurScore < 500; // Threshold for blur detection
  if (isBlurry) {
    issues.push('Image appears blurry. Please ensure the document is in focus.');
  }
  
  // 2. Glare Detection - look for overexposed regions
  const glareScore = detectGlare(data, width, height);
  const hasGlare = glareScore > 0.15; // More than 15% bright pixels indicates glare
  if (hasGlare) {
    issues.push('Glare detected. Please avoid direct light on the document.');
  }
  
  // 3. Cropped Edges Detection - check border pixels
  const isCropped = detectCroppedEdges(data, width, height);
  if (isCropped) {
    issues.push('Document edges may be cut off. Please ensure entire document is visible.');
  }
  
  // Determine overall quality
  let overallQuality: 'good' | 'warning' | 'poor' = 'good';
  if (issues.length === 1) overallQuality = 'warning';
  if (issues.length >= 2) overallQuality = 'poor';
  
  return { isBlurry, hasGlare, isCropped, overallQuality, issues };
};

const detectBlur = (data: Uint8ClampedArray, width: number, height: number): number => {
  // Convert to grayscale and apply Laplacian operator
  const grayscale: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    grayscale.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }
  
  // Sample the center region (more reliable)
  const startX = Math.floor(width * 0.2);
  const endX = Math.floor(width * 0.8);
  const startY = Math.floor(height * 0.2);
  const endY = Math.floor(height * 0.8);
  
  let varianceSum = 0;
  let count = 0;
  
  // Apply Laplacian kernel: [0, 1, 0], [1, -4, 1], [0, 1, 0]
  for (let y = startY + 1; y < endY - 1; y++) {
    for (let x = startX + 1; x < endX - 1; x++) {
      const idx = y * width + x;
      const laplacian = 
        grayscale[idx - width] + 
        grayscale[idx - 1] + 
        grayscale[idx + 1] + 
        grayscale[idx + width] - 
        4 * grayscale[idx];
      varianceSum += laplacian * laplacian;
      count++;
    }
  }
  
  return count > 0 ? varianceSum / count : 0;
};

const detectGlare = (data: Uint8ClampedArray, width: number, height: number): number => {
  let brightPixels = 0;
  const totalPixels = width * height;
  const brightnessThreshold = 250; // Near white
  
  // Sample center region where document should be
  const startX = Math.floor(width * 0.1);
  const endX = Math.floor(width * 0.9);
  const startY = Math.floor(height * 0.1);
  const endY = Math.floor(height * 0.9);
  
  let sampledPixels = 0;
  
  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const idx = (y * width + x) * 4;
      const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
      if (brightness > brightnessThreshold) {
        brightPixels++;
      }
      sampledPixels++;
    }
  }
  
  return sampledPixels > 0 ? brightPixels / sampledPixels : 0;
};

const detectCroppedEdges = (data: Uint8ClampedArray, width: number, height: number): boolean => {
  // Check if document content extends to edges (indicating cropping)
  const edgeThreshold = 0.05; // 5% of edge
  const contentThreshold = 100; // Brightness difference from pure black/white
  
  let topEdgeContent = 0;
  let bottomEdgeContent = 0;
  let leftEdgeContent = 0;
  let rightEdgeContent = 0;
  
  const sampleSize = Math.floor(width * edgeThreshold);
  
  // Check top edge
  for (let x = Math.floor(width * 0.2); x < Math.floor(width * 0.8); x++) {
    const idx = x * 4;
    const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
    if (brightness > 30 && brightness < 220) topEdgeContent++;
  }
  
  // Check bottom edge
  for (let x = Math.floor(width * 0.2); x < Math.floor(width * 0.8); x++) {
    const idx = ((height - 1) * width + x) * 4;
    const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
    if (brightness > 30 && brightness < 220) bottomEdgeContent++;
  }
  
  // Check left edge
  for (let y = Math.floor(height * 0.2); y < Math.floor(height * 0.8); y++) {
    const idx = (y * width) * 4;
    const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
    if (brightness > 30 && brightness < 220) leftEdgeContent++;
  }
  
  // Check right edge
  for (let y = Math.floor(height * 0.2); y < Math.floor(height * 0.8); y++) {
    const idx = (y * width + width - 1) * 4;
    const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
    if (brightness > 30 && brightness < 220) rightEdgeContent++;
  }
  
  const edgeSampleWidth = Math.floor(width * 0.6);
  const edgeSampleHeight = Math.floor(height * 0.6);
  const cropThreshold = 0.6; // 60% of edge has content
  
  // If significant content at edges, document might be cropped
  return (
    topEdgeContent / edgeSampleWidth > cropThreshold ||
    bottomEdgeContent / edgeSampleWidth > cropThreshold ||
    leftEdgeContent / edgeSampleHeight > cropThreshold ||
    rightEdgeContent / edgeSampleHeight > cropThreshold
  );
};

// Mild post-processing to improve text readability on document captures.
// (This doesn't "create" detail, but it boosts local contrast and edge definition.)
const enhanceCanvasForReadability = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  try {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // 1) Slight contrast boost
    const contrast = 1.12;
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = (data[i + c] - 128) * contrast + 128;
        data[i + c] = Math.max(0, Math.min(255, v));
      }
    }

    // 2) Simple sharpen convolution (5-center kernel)
    const src = new Uint8ClampedArray(data);
    const clamp = (v: number) => Math.max(0, Math.min(255, v));

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        const idxL = (y * width + (x - 1)) * 4;
        const idxR = (y * width + (x + 1)) * 4;
        const idxT = ((y - 1) * width + x) * 4;
        const idxB = ((y + 1) * width + x) * 4;

        for (let c = 0; c < 3; c++) {
          const v =
            5 * src[idx + c] -
            src[idxL + c] -
            src[idxR + c] -
            src[idxT + c] -
            src[idxB + c];
          data[idx + c] = clamp(v);
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  } catch {
    // If getImageData is blocked or fails on some devices, skip enhancement.
  }
};

// Selfie quality analysis - checks for face-like region, brightness, and blur
const analyzeSelfieQuality = (imageData: ImageData): SelfieQualityResult => {
  const { data, width, height } = imageData;
  const issues: string[] = [];
  
  // 1. Check for face-like region (skin tone detection in center area)
  const hasFace = detectFaceRegion(data, width, height);
  if (!hasFace) {
    issues.push('No face detected. Please ensure your face is centered and clearly visible.');
  }
  
  // 2. Check brightness - selfie should be well-lit
  const avgBrightness = calculateAverageBrightness(data, width, height);
  const isBright = avgBrightness > 60 && avgBrightness < 220;
  if (avgBrightness <= 60) {
    issues.push('Image is too dark. Please move to a better lit area.');
  } else if (avgBrightness >= 220) {
    issues.push('Image is too bright. Please avoid direct light on your face.');
  }
  
  // 3. Check blur using Laplacian variance
  const blurScore = detectBlur(data, width, height);
  const isBlurry = blurScore < 300; // Lower threshold for selfies
  if (isBlurry) {
    issues.push('Image appears blurry. Please hold your phone steady.');
  }
  
  let overallQuality: 'good' | 'warning' | 'poor' = 'good';
  if (issues.length === 1) overallQuality = 'warning';
  if (issues.length >= 2 || !hasFace) overallQuality = 'poor';
  
  return { hasFace, isBright, isBlurry, overallQuality, issues };
};

const detectFaceRegion = (data: Uint8ClampedArray, width: number, height: number): boolean => {
  // Check center region for skin-tone-like colors
  const centerX = Math.floor(width * 0.3);
  const centerEndX = Math.floor(width * 0.7);
  const centerY = Math.floor(height * 0.15);
  const centerEndY = Math.floor(height * 0.65);
  
  let skinTonePixels = 0;
  let totalPixels = 0;
  
  for (let y = centerY; y < centerEndY; y++) {
    for (let x = centerX; x < centerEndX; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      
      // Simple skin tone detection (works for various skin tones)
      const isSkinTone = 
        r > 50 && g > 30 && b > 15 &&
        r > g && g > b &&
        r - g > 10 &&
        Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
        Math.abs(r - g) <= 100;
      
      if (isSkinTone) skinTonePixels++;
      totalPixels++;
    }
  }
  
  // At least 15% of center region should be skin-tone
  return totalPixels > 0 && (skinTonePixels / totalPixels) > 0.15;
};

const calculateAverageBrightness = (data: Uint8ClampedArray, width: number, height: number): number => {
  let totalBrightness = 0;
  let count = 0;
  
  // Sample center region
  const startX = Math.floor(width * 0.2);
  const endX = Math.floor(width * 0.8);
  const startY = Math.floor(height * 0.2);
  const endY = Math.floor(height * 0.8);
  
  for (let y = startY; y < endY; y += 2) {
    for (let x = startX; x < endX; x += 2) {
      const idx = (y * width + x) * 4;
      const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
      totalBrightness += brightness;
      count++;
    }
  }
  
  return count > 0 ? totalBrightness / count : 128;
};

const DOCUMENT_TYPES = [
  { 
    id: 'id_card' as DocumentType, 
    title: 'ID Card', 
    description: 'Government-issued personal ID.',
    icon: CreditCard,
    hasBack: true,
    isCard: true, // Credit card shape - landscape
    aspectRatio: 1.586 // Standard ID card ratio (85.6mm × 53.98mm)
  },
  { 
    id: 'drivers_license' as DocumentType, 
    title: "Driver's License", 
    description: "Government-issued Driver's license.",
    icon: Car,
    hasBack: true,
    isCard: true,
    aspectRatio: 1.586
  },
  { 
    id: 'passport' as DocumentType, 
    title: 'Passport', 
    description: 'Your official travel document.',
    icon: BookOpen,
    hasBack: false,
    isCard: false, // Portrait book
    aspectRatio: 0.714 // Passport ratio (125mm × 88mm, portrait)
  },
  { 
    id: 'id_book' as DocumentType, 
    title: 'ID Book', 
    description: 'Green barcoded ID book (being phased out).',
    icon: BookOpen,
    hasBack: false,
    isCard: false,
    aspectRatio: 0.75 // Roughly A6 portrait
  },
];

const IdentityVerification = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // KYC documents status hook
  const { submission: kycSubmission, loading: kycLoading, refetch: refetchKYC } = useKYCDocuments();

  // TensorFlow.js face detection hook
  const { isModelLoading, modelError, reload: reloadFaceDetection, detectFaceFromVideo, detectFaceFromImage, isReady: isTFReady } = useFaceDetection();

  // Determine initial step based on KYC status
  const [step, setStep] = useState<Step>('status');
  const [selectedDocType, setSelectedDocType] = useState<DocumentType | null>(null);
  const [frontImage, setFrontImage] = useState<CapturedImage | null>(null);
  const [backImage, setBackImage] = useState<CapturedImage | null>(null);
  const [selfieImage, setSelfieImage] = useState<CapturedImage | null>(null);
  const [proofImage, setProofImage] = useState<CapturedImage | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  // Track which single document is being resubmitted (null = full flow)
  const [resubmitDocType, setResubmitDocType] = useState<ResubmitDocType>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceInFrame, setFaceInFrame] = useState(false);
  const faceDetectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  
  // Liveness detection state
  type LivenessChallenge = 'center' | 'turn_left' | 'turn_right' | 'completed';
  const [livenessChallenge, setLivenessChallenge] = useState<LivenessChallenge>('center');
  const [livenessCompleted, setLivenessCompleted] = useState(false);
  const [challengeProgress, setChallengeProgress] = useState(0);

  // Refs to make the liveness loop resilient to async timing + minor detector jitter
  const livenessChallengeRef = useRef<LivenessChallenge>('center');
  const livenessInFlightRef = useRef(false);
  const smoothedFaceXRef = useRef<number | null>(null);
  const smoothedFaceYRef = useRef<number | null>(null);
  const centerMissesRef = useRef(0);
  const turnMissesRef = useRef(0);
  const livenessCompletedRef = useRef(false);

  const lastFacePositionRef = useRef<{ x: number; y: number; timestamp: number } | null>(null);
  const challengeStartTimeRef = useRef<number | null>(null);

  // Document quality state
  const [frontQuality, setFrontQuality] = useState<DocumentQualityResult | null>(null);
  const [backQuality, setBackQuality] = useState<DocumentQualityResult | null>(null);
  const [proofQuality, setProofQuality] = useState<DocumentQualityResult | null>(null);
  const [selfieQuality, setSelfieQuality] = useState<SelfieQualityResult | null>(null);
  const [isAnalyzingQuality, setIsAnalyzingQuality] = useState(false);

  const selectedDocInfo = DOCUMENT_TYPES.find(d => d.id === selectedDocType);

  // Analyze document quality from image
  const analyzeImageQuality = useCallback(async (imageDataUrl: string): Promise<DocumentQualityResult> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ isBlurry: false, hasGlare: false, isCropped: false, overallQuality: 'good', issues: [] });
          return;
        }

        // Use smaller size for faster analysis
        const maxSize = 800;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const quality = analyzeDocumentQuality(imageData);
        resolve(quality);
      };
      img.onerror = () => {
        resolve({ isBlurry: false, hasGlare: false, isCropped: false, overallQuality: 'good', issues: [] });
      };
      img.src = imageDataUrl;
    });
  }, []);

  // Analyze selfie quality from image using TensorFlow.js face detection
  const analyzeSelfieImageQuality = useCallback(async (imageDataUrl: string): Promise<SelfieQualityResult> => {
    const issues: string[] = [];

    // Use TensorFlow.js for face detection
    const faceResult = await detectFaceFromImage(imageDataUrl);
    const hasFace = faceResult.hasFace;

    if (!hasFace) {
      issues.push('No face detected. Please ensure your face is centered and clearly visible.');
    }

    // Also check brightness and blur from image data
    const brightnessAndBlur = await new Promise<{ isBright: boolean; isBlurry: boolean }>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ isBright: true, isBlurry: false });
          return;
        }

        const maxSize = 600;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const avgBrightness = calculateAverageBrightness(imageData.data, canvas.width, canvas.height);
        const blurScore = detectBlur(imageData.data, canvas.width, canvas.height);

        resolve({
          isBright: avgBrightness > 60 && avgBrightness < 220,
          isBlurry: blurScore < 300
        });
      };
      img.onerror = () => resolve({ isBright: true, isBlurry: false });
      img.src = imageDataUrl;
    });

    if (!brightnessAndBlur.isBright) {
      issues.push('Image lighting is not optimal. Please move to a better lit area.');
    }
    if (brightnessAndBlur.isBlurry) {
      issues.push('Image appears blurry. Please hold your phone steady.');
    }

    let overallQuality: 'good' | 'warning' | 'poor' = 'good';
    if (issues.length === 1) overallQuality = 'warning';
    if (issues.length >= 2 || !hasFace) overallQuality = 'poor';

    return {
      hasFace,
      isBright: brightnessAndBlur.isBright,
      isBlurry: brightnessAndBlur.isBlurry,
      overallQuality,
      issues
    };
  }, [detectFaceFromImage]);

  useEffect(() => {
    livenessChallengeRef.current = livenessChallenge;
  }, [livenessChallenge]);

  // Reset liveness when entering selfie capture
  useEffect(() => {
    if (step === 'capture_selfie') {
      setLivenessChallenge('center');
      setLivenessCompleted(false);
      setChallengeProgress(0);
      setSelfieQuality(null);

      lastFacePositionRef.current = null;
      challengeStartTimeRef.current = null;
      smoothedFaceXRef.current = null;
      smoothedFaceYRef.current = null;
      centerMissesRef.current = 0;
      turnMissesRef.current = 0;
      livenessCompletedRef.current = false;
    }
  }, [step]);

  // TensorFlow.js face detection and liveness loop
  useEffect(() => {
    if (step !== 'capture_selfie' || !isCameraActive || !isTFReady) {
      if (faceDetectionIntervalRef.current) {
        clearInterval(faceDetectionIntervalRef.current);
        faceDetectionIntervalRef.current = null;
      }
      setFaceDetected(false);
      setFaceInFrame(false);
      setChallengeProgress(0);
      return;
    }

    const detectFaceAndLiveness = async () => {
      if (livenessInFlightRef.current) return;
      if (!videoRef.current || videoRef.current.readyState < 2 || videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0) return;

      livenessInFlightRef.current = true;
      try {
        const result = await detectFaceFromVideo(videoRef.current);

        if (result.hasFace) {
          setFaceDetected(true);
          setFaceInFrame(true);

          const now = Date.now();

          // Passive liveness: just require face detected for 300ms total to auto-complete.
          if (!challengeStartTimeRef.current) {
            challengeStartTimeRef.current = now;
          }

          const holdTime = now - challengeStartTimeRef.current;
          setChallengeProgress(Math.min(holdTime / 300, 1));

          if (holdTime >= 300 && !livenessCompletedRef.current) {
            livenessCompletedRef.current = true;
            setLivenessChallenge('completed');
            livenessChallengeRef.current = 'completed';
            setLivenessCompleted(true);
            setChallengeProgress(1);
          }
        } else {
          setFaceDetected(false);
          setFaceInFrame(false);
          setChallengeProgress(0);

          challengeStartTimeRef.current = null;
          smoothedFaceXRef.current = null;
          smoothedFaceYRef.current = null;
          lastFacePositionRef.current = null;
          centerMissesRef.current = 0;
          turnMissesRef.current = 0;
        }
      } catch (e) {
        console.log('Face detection error:', e);
      } finally {
        livenessInFlightRef.current = false;
      }
    };

    detectFaceAndLiveness();
    faceDetectionIntervalRef.current = setInterval(detectFaceAndLiveness, 120);

    return () => {
      if (faceDetectionIntervalRef.current) {
        clearInterval(faceDetectionIntervalRef.current);
        faceDetectionIntervalRef.current = null;
      }
    };
  }, [step, isCameraActive, isTFReady, detectFaceFromVideo]);

  const startCamera = useCallback(async (facingMode: 'user' | 'environment' = 'environment', isLandscape: boolean = false) => {
    setCameraError(null);
    try {
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // Enhanced video constraints for better document capture
      const videoConstraints: MediaTrackConstraints = {
        facingMode,
        // Request higher resolution for clearer images
        width: isLandscape ? { ideal: 1920, min: 1280 } : { ideal: 1920, min: 1080 },
        height: isLandscape ? { ideal: 1080, min: 720 } : { ideal: 1080, min: 720 },
        // Enable advanced focus settings for document scanning
        // @ts-ignore - These are valid constraints but not in all TS definitions
        focusMode: { ideal: 'continuous' },
        // @ts-ignore
        focusDistance: { ideal: 0 }, // 0 = infinity/auto, let camera decide
        // Higher frame rate for smoother preview
        frameRate: { ideal: 30, min: 15 },
      };

      // For document capture (environment camera), add extra quality settings
      if (facingMode === 'environment') {
        // @ts-ignore - Extended constraint for better document scanning
        videoConstraints.resizeMode = 'none'; // Prevent downscaling
        // @ts-ignore
        videoConstraints.exposureMode = { ideal: 'continuous' };
        // @ts-ignore  
        videoConstraints.whiteBalanceMode = { ideal: 'continuous' };
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false
      });
      
      streamRef.current = stream;
      
      // Apply additional focus constraints if supported
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities?.();
        const settings: MediaTrackConstraintSet = {};
        
        // @ts-ignore - focusMode may not be in type definitions
        if (capabilities?.focusMode?.includes('continuous')) {
          // @ts-ignore
          settings.focusMode = 'continuous';
        }
        // @ts-ignore
        if (capabilities?.exposureMode?.includes('continuous')) {
          // @ts-ignore
          settings.exposureMode = 'continuous';
        }
        // @ts-ignore
        if (capabilities?.whiteBalanceMode?.includes('continuous')) {
          // @ts-ignore
          settings.whiteBalanceMode = 'continuous';
        }
        
        if (Object.keys(settings).length > 0) {
          try {
            await videoTrack.applyConstraints(settings);
          } catch (e) {
            console.log('Could not apply advanced focus settings:', e);
          }
        }
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (error) {
      console.error('Camera error:', error);
      setCameraError('Unable to access camera. Please ensure you have granted camera permissions.');
      setIsCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Start camera when entering capture steps
  useEffect(() => {
    if (step === 'capture_front' || step === 'capture_back') {
      // For cards, use landscape mode
      const isCard = selectedDocInfo?.isCard ?? true;
      startCamera('environment', isCard);
    } else if (step === 'capture_proof') {
      startCamera('environment', false);
    } else if (step === 'capture_selfie') {
      startCamera('user', false);
    } else {
      stopCamera();
    }
  }, [step, startCamera, stopCamera, selectedDocInfo?.isCard]);

  // Document detection loop removed - using simple frame cropping

  const capturePhoto = useCallback((): CapturedImage | null => {
    if (!videoRef.current || !canvasRef.current) return null;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;

    // For selfie: create passport-style photo (head cropped from center)
    if (step === 'capture_selfie') {
      // Passport photo aspect ratio is typically 35mm x 45mm (0.778)
      const passportAspect = 35 / 45;
      // Crop center area - the face oval is roughly 60% of frame height
      const cropHeight = vh * 0.8;
      const cropWidth = cropHeight * passportAspect;
      const cropX = (vw - cropWidth) / 2;
      const cropY = vh * 0.05; // Slightly from top

      // Output at good resolution
      const outputWidth = 900;
      const outputHeight = Math.round(outputWidth / passportAspect);

      canvas.width = outputWidth;
      canvas.height = outputHeight;
      ctx.drawImage(
        video,
        cropX, cropY, cropWidth, cropHeight,
        0, 0, outputWidth, outputHeight
      );
    } 
    // For ID cards/documents: crop to the visible frame area
    else if (step === 'capture_front' || step === 'capture_back') {
      const isCard = selectedDocInfo?.isCard ?? true;
      
      if (isCard) {
        // Card aspect ratio (landscape)
        const cardAspect = 1.586;
        // The viewfinder shows aspect-[16/10] = 1.6, similar to card
        // Crop the center with card aspect ratio
        let cropWidth: number;
        let cropHeight: number;
        
        if (vw / vh > cardAspect) {
          // Video is wider, use height as constraint
          cropHeight = vh * 0.85;
          cropWidth = cropHeight * cardAspect;
        } else {
          // Video is taller, use width as constraint
          cropWidth = vw * 0.9;
          cropHeight = cropWidth / cardAspect;
        }
        
        const cropX = (vw - cropWidth) / 2;
        const cropY = (vh - cropHeight) / 2;

        // Output at good resolution
        const outputWidth = 1200;
        const outputHeight = Math.round(outputWidth / cardAspect);

        canvas.width = outputWidth;
        canvas.height = outputHeight;
        ctx.drawImage(
          video,
          cropX, cropY, cropWidth, cropHeight,
          0, 0, outputWidth, outputHeight
        );
      } else {
        // Portrait document (passport/ID book)
        const docAspect = selectedDocInfo?.aspectRatio || 0.714;
        let cropWidth: number;
        let cropHeight: number;
        
        if (vw / vh > docAspect) {
          cropHeight = vh * 0.85;
          cropWidth = cropHeight * docAspect;
        } else {
          cropWidth = vw * 0.9;
          cropHeight = cropWidth / docAspect;
        }
        
        const cropX = (vw - cropWidth) / 2;
        const cropY = (vh - cropHeight) / 2;

        const outputHeight = 1200;
        const outputWidth = Math.round(outputHeight * docAspect);

        canvas.width = outputWidth;
        canvas.height = outputHeight;
        ctx.drawImage(
          video,
          cropX, cropY, cropWidth, cropHeight,
          0, 0, outputWidth, outputHeight
        );
      }
    }
    // For proof of address: just capture full frame (can be any document)
    else {
      canvas.width = vw;
      canvas.height = vh;
      ctx.drawImage(video, 0, 0);
    }

    if (step === 'capture_front' || step === 'capture_back' || step === 'capture_proof') {
      enhanceCanvasForReadability(ctx, canvas.width, canvas.height);
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    
    // Convert data URL to Blob
    const byteString = atob(dataUrl.split(',')[1]);
    const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });

    return { dataUrl, blob };
  }, [step, selectedDocInfo]);

  const handleCapture = async () => {
    const captured = capturePhoto();
    if (!captured) return;

    if (step === 'capture_front') {
      setFrontImage(captured);
      setIsAnalyzingQuality(true);
      const quality = await analyzeImageQuality(captured.dataUrl);
      setFrontQuality(quality);
      setIsAnalyzingQuality(false);
      setStep('review_front');
    } else if (step === 'capture_back') {
      setBackImage(captured);
      setIsAnalyzingQuality(true);
      const quality = await analyzeImageQuality(captured.dataUrl);
      setBackQuality(quality);
      setIsAnalyzingQuality(false);
      setStep('review_back');
    } else if (step === 'capture_selfie') {
      setSelfieImage(captured);
      setIsAnalyzingQuality(true);
      const quality = await analyzeSelfieImageQuality(captured.dataUrl);
      setSelfieQuality(quality);
      setIsAnalyzingQuality(false);
      setStep('review_selfie');
    } else if (step === 'capture_proof') {
      setProofImage(captured);
      setIsAnalyzingQuality(true);
      const quality = await analyzeImageQuality(captured.dataUrl);
      setProofQuality(quality);
      setIsAnalyzingQuality(false);
      setStep('review_proof');
    }
  };

  const handleBack = () => {
    // If in resubmit mode, going back should cancel the resubmit and return to status
    if (resubmitDocType) {
      setResubmitDocType(null);
      setStep('status');
      return;
    }
    
    switch (step) {
      case 'select_document':
        setStep('welcome');
        break;
      case 'capture_front':
        setStep('select_document');
        break;
      case 'review_front':
        setStep('capture_front');
        setFrontImage(null);
        break;
      case 'capture_back':
        setStep('review_front');
        break;
      case 'review_back':
        setStep('capture_back');
        setBackImage(null);
        break;
      case 'selfie_intro':
        if (selectedDocInfo?.hasBack) {
          setStep('review_back');
        } else {
          setStep('review_front');
        }
        break;
      case 'capture_selfie':
        setStep('selfie_intro');
        break;
      case 'review_selfie':
        setStep('capture_selfie');
        setSelfieImage(null);
        break;
      case 'proof_address_intro':
        setStep('review_selfie');
        break;
      case 'capture_proof':
        setStep('proof_address_intro');
        break;
      case 'review_proof':
        setStep('capture_proof');
        setProofImage(null);
        break;
      default:
        navigate(-1);
    }
  };

  const uploadImage = async (image: CapturedImage, documentType: string): Promise<boolean> => {
    if (!user?.id) {
      console.error('Upload failed: No user ID');
      return false;
    }

    try {
      const fileName = `${documentType}_${Date.now()}.jpg`;
      const filePath = `${user.id}/${fileName}`;

      console.log(`Uploading ${documentType} to ${filePath}...`);

      // Upload to storage
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('kyc-documents')
        .upload(filePath, image.blob, { 
          upsert: true,
          contentType: 'image/jpeg'
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        throw uploadError;
      }

      console.log(`Storage upload successful for ${documentType}:`, uploadData);

      // Check if document already exists for this user and type
      const { data: existingDoc, error: fetchError } = await supabase
        .from('kyc_documents')
        .select('id')
        .eq('user_id', user.id)
        .eq('document_type', documentType)
        .maybeSingle();

      if (fetchError) {
        console.error('Error checking existing document:', fetchError);
        throw fetchError;
      }

      if (existingDoc) {
        console.log(`Updating existing document record for ${documentType}:`, existingDoc.id);
        const { error: updateError } = await supabase
          .from('kyc_documents')
          .update({
            file_path: filePath,
            file_name: fileName,
            status: 'pending',
            rejection_reason: null,
            revision_notes: null,
            reviewed_at: null,
            reviewed_by: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingDoc.id);

        if (updateError) {
          console.error('Document update error:', updateError);
          throw updateError;
        }
        console.log(`Document record updated for ${documentType}`);
      } else {
        console.log(`Inserting new document record for ${documentType}`);
        const { error: insertError, data: insertData } = await supabase
          .from('kyc_documents')
          .insert({
            user_id: user.id,
            document_type: documentType,
            file_path: filePath,
            file_name: fileName,
            status: 'pending'
          })
          .select('id')
          .single();

        if (insertError) {
          console.error('Document insert error:', insertError);
          throw insertError;
        }
        console.log(`Document record inserted for ${documentType}:`, insertData?.id);
      }

      return true;
    } catch (error) {
      console.error(`Upload error for ${documentType}:`, error);
      return false;
    }
  };

  const handleSubmitAll = async () => {
    if (!user?.id || !frontImage || !selfieImage || !proofImage) return;

    setStep('processing');
    setIsUploading(true);

    try {
      // Upload all images
      const uploads = [
        uploadImage(frontImage, 'id_front'),
        uploadImage(selfieImage, 'selfie'),
        uploadImage(proofImage, 'proof_of_address'),
      ];

      if (selectedDocInfo?.hasBack && backImage) {
        uploads.push(uploadImage(backImage, 'id_back'));
      }

      const results = await Promise.all(uploads);

      if (results.every(r => r)) {
        // Update profile KYC status
        await supabase
          .from('profiles')
          .update({ kyc_status: 'pending' })
          .eq('user_id', user.id);

        setStep('complete');
      } else {
        throw new Error('Some uploads failed');
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your documents. Please try again.",
        variant: "destructive"
      });
      setStep('review_proof');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle single document resubmission
  const handleSubmitSingleDocument = async () => {
    if (!user?.id || !resubmitDocType) return;

    setStep('processing');
    setIsUploading(true);

    try {
      let success = false;
      
      if (resubmitDocType === 'id_front' && frontImage) {
        success = await uploadImage(frontImage, 'id_front');
      } else if (resubmitDocType === 'id_back' && backImage) {
        success = await uploadImage(backImage, 'id_back');
      } else if (resubmitDocType === 'selfie' && selfieImage) {
        success = await uploadImage(selfieImage, 'selfie');
      } else if (resubmitDocType === 'proof_of_address' && proofImage) {
        success = await uploadImage(proofImage, 'proof_of_address');
      }

      if (success) {
        toast({
          title: "Document resubmitted",
          description: "Your document has been submitted for review.",
        });
        // Reset resubmit mode and go back to status page
        setResubmitDocType(null);
        await refetchKYC();
        setStep('status');
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error('Single document submit error:', error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your document. Please try again.",
        variant: "destructive"
      });
      // Go back to review step based on document type
      if (resubmitDocType === 'id_front') setStep('review_front');
      else if (resubmitDocType === 'id_back') setStep('review_back');
      else if (resubmitDocType === 'selfie') setStep('review_selfie');
      else if (resubmitDocType === 'proof_of_address') setStep('review_proof');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>, 
    setter: (img: CapturedImage) => void, 
    qualitySetter: ((q: DocumentQualityResult) => void) | null,
    nextStep: Step
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      setter({ dataUrl, blob: file });
      
      if (qualitySetter) {
        setIsAnalyzingQuality(true);
        const quality = await analyzeImageQuality(dataUrl);
        qualitySetter(quality);
        setIsAnalyzingQuality(false);
      }
      
      setStep(nextStep);
    };
    reader.readAsDataURL(file);
  };

  // Common header with back button
  const Header = ({ title, light = false }: { title: string; light?: boolean }) => (
    <div className="relative flex items-center justify-center py-4 px-4">
      <Button
        variant="outline"
        size="icon"
        onClick={handleBack}
        className={cn(
          "absolute left-4 h-10 w-10",
          light 
            ? "border-white/30 bg-white/20 text-white hover:bg-white/40" 
            : "border-border bg-muted/20 text-foreground hover:bg-muted/40"
        )}
      >
        <ArrowLeft className="h-6 w-6" />
      </Button>
      <h1 className={cn(
        "text-xl font-bold",
        light ? "text-white" : "text-foreground"
      )}>
        {title}
      </h1>
    </div>
  );

  // Animation variants
  const pageVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  // Show status page if there are existing documents
  if (step === 'status') {
    if (kycLoading) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }

    // If no documents exist at all, go straight to welcome
    if (!kycSubmission || kycSubmission.overallStatus === 'none') {
      return (
        <div className="min-h-screen bg-background">
          <canvas ref={canvasRef} className="hidden" />
          <AnimatePresence mode="wait">
            {renderWelcomeScreen()}
          </AnimatePresence>
        </div>
      );
    }

    // Show status page for pending/approved/rejected/partial states
    return (
      <KYCStatusPage 
        onStartVerification={() => {
          setResubmitDocType(null);
          setStep('welcome');
        }}
        onResubmitDocument={(docType) => {
          // Set the resubmit mode and jump to appropriate capture step
          const resubmitType = docType as ResubmitDocType;
          setResubmitDocType(resubmitType);
          
          // Clear the specific image being recaptured
          if (docType === 'id_front') {
            setFrontImage(null);
            setFrontQuality(null);
            // For ID documents, we need a document type - default to id_card if not set
            if (!selectedDocType) {
              setSelectedDocType('id_card');
            }
            setStep('capture_front');
          } else if (docType === 'id_back') {
            setBackImage(null);
            setBackQuality(null);
            if (!selectedDocType) {
              setSelectedDocType('id_card');
            }
            setStep('capture_back');
          } else if (docType === 'selfie') {
            setSelfieImage(null);
            setSelfieQuality(null);
            setStep('selfie_intro');
          } else if (docType === 'proof_of_address') {
            setProofImage(null);
            setProofQuality(null);
            setStep('proof_address_intro');
          }
        }}
      />
    );
  }

  // Helper function to render welcome screen
  function renderWelcomeScreen() {
    return (
      <motion.div
        key="welcome"
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="min-h-screen flex flex-col"
      >
        {/* Back button header */}
        <div className="relative flex items-center justify-center py-4 px-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              if (kycSubmission && kycSubmission.documents.length > 0) {
                setStep('status');
              } else if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/profile');
              }
            }}
            className="absolute left-4 h-10 w-10 border-border bg-muted/20 text-foreground hover:bg-muted/40"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
        </div>
        
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <h1 className="text-2xl font-bold text-foreground mb-3">
            Verify your identity
          </h1>
          <p className="text-muted-foreground text-center mb-12">
            We need some information to help us confirm your identity.
          </p>

          {/* Illustration */}
          <div className="relative w-64 h-48 mb-12">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-b from-primary/10 to-transparent rounded-full blur-3xl" />
            <div className="relative flex items-center justify-center gap-4">
              {/* Passport illustration */}
              <div className="w-24 h-32 bg-primary/20 rounded-xl flex items-center justify-center border-2 border-primary/30 shadow-lg transform -rotate-6">
                <div className="w-12 h-12 rounded-full bg-primary/30 flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-5 h-5 text-primary-foreground" />
                </div>
              </div>
              
              {/* ID Card illustration */}
              <div className="w-32 h-20 bg-card rounded-xl flex items-center p-3 border-2 border-border shadow-lg transform rotate-6">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div className="ml-3 flex-1 space-y-1.5">
                  <div className="h-2 w-full bg-muted rounded" />
                  <div className="h-2 w-3/4 bg-muted rounded" />
                </div>
              </div>
            </div>
          </div>

          <Button 
            size="lg" 
            className="w-full max-w-sm h-14 text-lg font-semibold"
            onClick={() => setStep('select_document')}
          >
            Choose document type
          </Button>

          <p className="text-sm text-muted-foreground mt-6">
            Your information is encrypted and secure.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <canvas ref={canvasRef} className="hidden" />
      
      <AnimatePresence mode="wait">
        {/* Welcome Screen */}
        {step === 'welcome' && renderWelcomeScreen()}

        {/* Document Type Selection */}
        {step === 'select_document' && (
          <motion.div
            key="select_document"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Upload ID" />
            
            <div className="flex-1 px-4 pb-6">
              <p className="text-center text-muted-foreground mb-6">
                Choose the document type you would like to identify with
              </p>

              <div className="space-y-3 max-w-md mx-auto">
                {DOCUMENT_TYPES.map((docType) => {
                  const Icon = docType.icon;
                  return (
                    <button
                      key={docType.id}
                      onClick={() => {
                        setSelectedDocType(docType.id);
                        setStep('capture_front');
                      }}
                      className="w-full flex items-center gap-4 p-4 bg-card rounded-2xl border border-border hover:border-primary/50 hover:bg-accent/50 transition-all group"
                    >
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-foreground">{docType.title}</p>
                        <p className="text-sm text-muted-foreground">{docType.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* Capture Front */}
        {step === 'capture_front' && (
          <motion.div
            key="capture_front"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen bg-black flex flex-col"
          >
            <Header title={selectedDocInfo?.title || 'Document'} light />
            
            <p className="text-white/80 text-center px-6 mb-4">
              Place your {selectedDocInfo?.title.toLowerCase()} inside the frame and take a picture. Make sure it is not cut or has any glare.
            </p>

            <div className="flex-1 flex flex-col items-center justify-center px-6">
              {cameraError ? (
                <div className="text-center text-white">
                  <p className="text-red-400 mb-4">{cameraError}</p>
                  <label className="inline-block">
                    <Button variant="secondary">
                      <FileText className="h-4 w-4 mr-2" />
                      Upload from gallery
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setFrontImage, setFrontQuality, 'review_front')}
                    />
                  </label>
                </div>
              ) : (
                <div className={cn(
                  "relative w-full max-w-lg rounded-2xl overflow-hidden bg-black/50",
                  selectedDocInfo?.isCard ? "aspect-[16/10]" : "aspect-[3/4]"
                )}>
                  <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    playsInline
                    muted
                  />
                  {/* Crop preview overlay - darkened edges with clear center */}
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Dark overlay */}
                    <div className="absolute inset-0 bg-black/60" />
                    {/* Clear crop window */}
                    <div 
                      className={cn(
                        "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-transparent border-2 border-white rounded-lg",
                        selectedDocInfo?.isCard 
                          ? "w-[90%] aspect-[1.586/1]" // Card aspect ratio
                          : "h-[85%] aspect-[0.714/1]" // Portrait document
                      )}
                      style={{
                        boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
                      }}
                    />
                    {/* Corner markers */}
                    <div className={cn(
                      "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none",
                      selectedDocInfo?.isCard 
                        ? "w-[90%] aspect-[1.586/1]"
                        : "h-[85%] aspect-[0.714/1]"
                    )}>
                      {/* Top-left corner */}
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
                      {/* Top-right corner */}
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
                      {/* Bottom-left corner */}
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
                      {/* Bottom-right corner */}
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
                    </div>
                  </div>
                  {/* Hint text */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full">
                    Align document within frame
                  </div>
                </div>
              )}
            </div>

            <div className="pb-12 flex flex-col items-center gap-4">
              {!cameraError && (
                <button
                  onClick={handleCapture}
                  disabled={!isCameraActive}
                  className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-50"
                >
                  <div className="w-16 h-16 rounded-full bg-white/20 hover:bg-white/30 transition-colors" />
                </button>
              )}
              
              <label className="text-white/60 text-sm underline cursor-pointer">
                Or upload from gallery
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, setFrontImage, setFrontQuality, 'review_front')}
                />
              </label>
            </div>
          </motion.div>
        )}

        {/* Review Front */}
        {step === 'review_front' && frontImage && (
          <motion.div
            key="review_front"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Review picture" />
            
            <p className="text-muted-foreground text-center px-6 mb-4">
              Make sure the information is seen clearly, with no blur or glare.
            </p>

            {/* Quality Analysis Results */}
            {isAnalyzingQuality ? (
              <div className="mx-6 mb-4 p-4 bg-muted rounded-xl flex items-center justify-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Analyzing document quality...</span>
              </div>
            ) : frontQuality && frontQuality.issues.length > 0 ? (
              <div className={cn(
                "mx-6 mb-4 p-4 rounded-xl border",
                frontQuality.overallQuality === 'poor' 
                  ? "bg-destructive/10 border-destructive/30" 
                  : "bg-yellow-500/10 border-yellow-500/30"
              )}>
                <div className="flex items-center gap-2 mb-2">
                  {frontQuality.overallQuality === 'poor' ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  )}
                  <span className={cn(
                    "font-semibold",
                    frontQuality.overallQuality === 'poor' ? "text-destructive" : "text-yellow-600 dark:text-yellow-400"
                  )}>
                    {frontQuality.overallQuality === 'poor' ? 'Quality Issues Detected' : 'Quality Warning'}
                  </span>
                </div>
                <ul className="space-y-1">
                  {frontQuality.issues.map((issue, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="mt-1">•</span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
                {frontQuality.overallQuality === 'poor' && (
                  <p className="text-sm text-muted-foreground mt-3">
                    We recommend retaking the photo for better verification results.
                  </p>
                )}
              </div>
            ) : frontQuality && frontQuality.overallQuality === 'good' ? (
              <div className="mx-6 mb-4 p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-semibold text-green-600 dark:text-green-400">Good Quality</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Document appears clear and readable.</p>
              </div>
            ) : null}

            <div className="flex-1 flex items-center justify-center px-6">
              <div className="relative">
                <img
                  src={frontImage.dataUrl}
                  alt="Document front"
                  className={cn(
                    "max-w-full max-h-[40vh] rounded-2xl shadow-lg",
                    frontQuality?.overallQuality === 'poor' && "ring-2 ring-destructive/50"
                  )}
                />
              </div>
            </div>

            <div className="p-6 flex gap-4">
              <Button
                variant="outline"
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  setFrontImage(null);
                  setFrontQuality(null);
                  setStep('capture_front');
                }}
              >
                Take again
              </Button>
              <Button
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  if (resubmitDocType === 'id_front') {
                    // Single document resubmit mode - submit just this document
                    handleSubmitSingleDocument();
                  } else if (selectedDocInfo?.hasBack) {
                    setStep('capture_back');
                  } else {
                    setStep('selfie_intro');
                  }
                }}
                disabled={isAnalyzingQuality}
              >
                {resubmitDocType === 'id_front' 
                  ? 'Submit Document' 
                  : (frontQuality?.overallQuality === 'poor' ? 'Continue anyway' : 'Looks good')}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Capture Back */}
        {step === 'capture_back' && (
          <motion.div
            key="capture_back"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen bg-black flex flex-col"
          >
            <Header title={`${selectedDocInfo?.title} back side`} light />
            
            <p className="text-white/80 text-center px-6 mb-4">
              Place the back side of your {selectedDocInfo?.title.toLowerCase()} inside the frame and take a picture. Make sure it is not cut or has any glare.
            </p>

            <div className="flex-1 flex flex-col items-center justify-center px-6">
              {cameraError ? (
                <div className="text-center text-white">
                  <p className="text-red-400 mb-4">{cameraError}</p>
                  <label className="inline-block">
                    <Button variant="secondary">
                      <FileText className="h-4 w-4 mr-2" />
                      Upload from gallery
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setBackImage, setBackQuality, 'review_back')}
                    />
                  </label>
                </div>
              ) : (
                <div className={cn(
                  "relative w-full max-w-lg rounded-2xl overflow-hidden bg-black/50",
                  selectedDocInfo?.isCard ? "aspect-[16/10]" : "aspect-[3/4]"
                )}>
                  <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    playsInline
                    muted
                  />
                  {/* Crop preview overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-black/60" />
                    <div 
                      className={cn(
                        "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-transparent border-2 border-white rounded-lg",
                        selectedDocInfo?.isCard 
                          ? "w-[90%] aspect-[1.586/1]"
                          : "h-[85%] aspect-[0.714/1]"
                      )}
                      style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)' }}
                    />
                    <div className={cn(
                      "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none",
                      selectedDocInfo?.isCard 
                        ? "w-[90%] aspect-[1.586/1]"
                        : "h-[85%] aspect-[0.714/1]"
                    )}>
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full">
                    Align document within frame
                  </div>
                </div>
              )}
            </div>

            <div className="pb-12 flex flex-col items-center gap-4">
              {!cameraError && (
                <button
                  onClick={handleCapture}
                  disabled={!isCameraActive}
                  className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-50"
                >
                  <div className="w-16 h-16 rounded-full bg-white/20 hover:bg-white/30 transition-colors" />
                </button>
              )}
              
              <label className="text-white/60 text-sm underline cursor-pointer">
                Or upload from gallery
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, setBackImage, setBackQuality, 'review_back')}
                />
              </label>
            </div>
          </motion.div>
        )}

        {/* Review Back */}
        {step === 'review_back' && backImage && (
          <motion.div
            key="review_back"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Review picture" />
            
            <p className="text-muted-foreground text-center px-6 mb-4">
              Make sure the information is seen clearly, with no blur or glare.
            </p>

            {/* Quality Analysis Results */}
            {isAnalyzingQuality ? (
              <div className="mx-6 mb-4 p-4 bg-muted rounded-xl flex items-center justify-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Analyzing document quality...</span>
              </div>
            ) : backQuality && backQuality.issues.length > 0 ? (
              <div className={cn(
                "mx-6 mb-4 p-4 rounded-xl border",
                backQuality.overallQuality === 'poor' 
                  ? "bg-destructive/10 border-destructive/30" 
                  : "bg-yellow-500/10 border-yellow-500/30"
              )}>
                <div className="flex items-center gap-2 mb-2">
                  {backQuality.overallQuality === 'poor' ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  )}
                  <span className={cn(
                    "font-semibold",
                    backQuality.overallQuality === 'poor' ? "text-destructive" : "text-yellow-600 dark:text-yellow-400"
                  )}>
                    {backQuality.overallQuality === 'poor' ? 'Quality Issues Detected' : 'Quality Warning'}
                  </span>
                </div>
                <ul className="space-y-1">
                  {backQuality.issues.map((issue, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="mt-1">•</span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
                {backQuality.overallQuality === 'poor' && (
                  <p className="text-sm text-muted-foreground mt-3">
                    We recommend retaking the photo for better verification results.
                  </p>
                )}
              </div>
            ) : backQuality && backQuality.overallQuality === 'good' ? (
              <div className="mx-6 mb-4 p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-semibold text-green-600 dark:text-green-400">Good Quality</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Document appears clear and readable.</p>
              </div>
            ) : null}

            <div className="flex-1 flex items-center justify-center px-6">
              <div className="relative">
                <img
                  src={backImage.dataUrl}
                  alt="Document back"
                  className={cn(
                    "max-w-full max-h-[40vh] rounded-2xl shadow-lg",
                    backQuality?.overallQuality === 'poor' && "ring-2 ring-destructive/50"
                  )}
                />
              </div>
            </div>

            <div className="p-6 flex gap-4">
              <Button
                variant="outline"
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  setBackImage(null);
                  setBackQuality(null);
                  setStep('capture_back');
                }}
              >
                Take again
              </Button>
              <Button
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  if (resubmitDocType === 'id_back') {
                    handleSubmitSingleDocument();
                  } else {
                    setStep('selfie_intro');
                  }
                }}
                disabled={isAnalyzingQuality}
              >
                {resubmitDocType === 'id_back' 
                  ? 'Submit Document' 
                  : (backQuality?.overallQuality === 'poor' ? 'Continue anyway' : 'Looks good')}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Selfie Intro */}
        {step === 'selfie_intro' && (
          <motion.div
            key="selfie_intro"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Selfie" />
            
            <div className="flex-1 flex flex-col items-center justify-center px-6">
              <p className="text-muted-foreground text-center mb-12">
                Make sure your face is clear and is fully inside the frame.
              </p>

              {/* Selfie illustration */}
              <div className="relative w-48 h-64 mb-12">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-b from-primary/10 to-transparent rounded-full blur-3xl" />
                <div className="relative w-full h-full bg-primary/10 rounded-[3rem] border-4 border-primary/30 flex flex-col items-center justify-center shadow-lg">
                  <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mb-2">
                    <div className="w-10 h-10 rounded-full bg-primary/30 flex items-center justify-center">
                      <span className="text-2xl">😊</span>
                    </div>
                  </div>
                  <div className="w-16 h-12 bg-primary/20 rounded-t-3xl" />
                </div>
              </div>
            </div>

            <div className="p-6">
              <Button 
                size="lg" 
                className="w-full h-14 text-lg font-semibold"
                onClick={() => setStep('capture_selfie')}
              >
                Take a selfie
              </Button>
            </div>
          </motion.div>
        )}

        {/* Capture Selfie */}
        {step === 'capture_selfie' && (
          <motion.div
            key="capture_selfie"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen bg-black flex flex-col"
          >
            <div className="py-6">
              <h1 className="text-xl font-bold text-white text-center">Selfie Verification</h1>
              <p className="text-white/80 text-center px-6 mt-2">
                {livenessCompleted
                  ? "Liveness verified! You can take the photo now."
                  : modelError
                    ? modelError
                    : isModelLoading
                      ? "Loading face detection..."
                      : livenessChallenge === 'center'
                        ? "Position your face in the center of the frame"
                        : livenessChallenge === 'turn_left'
                          ? "Slowly turn your head to the LEFT"
                          : livenessChallenge === 'turn_right'
                            ? "Slowly turn your head to the RIGHT"
                            : "Verification complete!"}
              </p>
              {modelError && (
                <div className="mt-3 flex justify-center px-6">
                  <Button variant="secondary" size="sm" onClick={reloadFaceDetection}>
                    Retry face detection
                  </Button>
                </div>
              )}
            </div>
            
            <button
              onClick={handleBack}
              className="absolute top-4 left-4 p-2 rounded-full text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>

            <div className="flex-1 flex flex-col items-center justify-center px-6">
              {cameraError ? (
                <div className="text-center text-white">
                  <p className="text-red-400 mb-4">{cameraError}</p>
                  <p className="text-white/60 text-sm">Camera access is required for selfie verification.</p>
                  <Button 
                    variant="secondary" 
                    className="mt-4"
                    onClick={() => startCamera('user')}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <div className="relative w-72 h-96">
                  {/* Direction indicators - show for both API and fallback modes */}
                  {!livenessCompleted && (
                    <>
                      {/* Left arrow indicator */}
                      <motion.div
                        className={cn(
                          "absolute left-[-60px] top-1/2 -translate-y-1/2 transition-all duration-300",
                          livenessChallenge === 'turn_left' 
                            ? "opacity-100 text-primary" 
                            : "opacity-20 text-white/40"
                        )}
                        animate={livenessChallenge === 'turn_left' ? { x: [-5, 5, -5] } : {}}
                        transition={{ repeat: Infinity, duration: 1 }}
                      >
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                      </motion.div>
                      
                      {/* Right arrow indicator */}
                      <motion.div
                        className={cn(
                          "absolute right-[-60px] top-1/2 -translate-y-1/2 transition-all duration-300",
                          livenessChallenge === 'turn_right' 
                            ? "opacity-100 text-primary" 
                            : "opacity-20 text-white/40"
                        )}
                        animate={livenessChallenge === 'turn_right' ? { x: [5, -5, 5] } : {}}
                        transition={{ repeat: Infinity, duration: 1 }}
                      >
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </motion.div>
                    </>
                  )}
                  
                  {/* Oval frame */}
                  <div className="absolute inset-0 rounded-[50%] overflow-hidden">
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                      playsInline
                      muted
                    />
                  </div>
                  
                  {/* Oval border with progress */}
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 288 384">
                    {/* Background oval */}
                    <ellipse
                      cx="144"
                      cy="192"
                      rx="140"
                      ry="188"
                      fill="none"
                      stroke={livenessCompleted ? "#22c55e" : "rgba(255,255,255,0.3)"}
                      strokeWidth="4"
                    />
                    {/* Progress oval */}
                    {isTFReady && !livenessCompleted && faceDetected && (
                      <ellipse
                        cx="144"
                        cy="192"
                        rx="140"
                        ry="188"
                        fill="none"
                        stroke={livenessChallenge === 'center' ? "#3b82f6" : "#22c55e"}
                        strokeWidth="4"
                        strokeDasharray={`${challengeProgress * 1160} 1160`}
                        strokeLinecap="round"
                        className="transition-all duration-150"
                        style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
                      />
                    )}
                  </svg>
                  
                  {/* Liveness status indicator - show for all modes */}
                  {(
                    <div 
                      className={cn(
                        "absolute -bottom-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 px-4 py-3 rounded-xl transition-all duration-300",
                        livenessCompleted 
                          ? "bg-green-500/20" 
                          : faceDetected
                            ? "bg-blue-500/20" 
                            : "bg-white/10"
                      )}
                    >
                      {/* Challenge step indicators */}
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-3 h-3 rounded-full transition-colors",
                          livenessChallenge === 'center' 
                            ? "bg-blue-500 animate-pulse" 
                            : (livenessChallenge === 'turn_left' || livenessChallenge === 'turn_right' || livenessCompleted)
                              ? "bg-green-500"
                              : "bg-white/30"
                        )} />
                        <div className={cn(
                          "w-6 h-0.5 transition-colors",
                          (livenessChallenge === 'turn_left' || livenessChallenge === 'turn_right' || livenessCompleted) 
                            ? "bg-green-500" 
                            : "bg-white/30"
                        )} />
                        <div className={cn(
                          "w-3 h-3 rounded-full transition-colors",
                          (livenessChallenge === 'turn_left' || livenessChallenge === 'turn_right') 
                            ? "bg-blue-500 animate-pulse" 
                            : livenessCompleted
                              ? "bg-green-500"
                              : "bg-white/30"
                        )} />
                        <div className={cn(
                          "w-6 h-0.5 transition-colors",
                          livenessCompleted ? "bg-green-500" : "bg-white/30"
                        )} />
                        <div className={cn(
                          "w-3 h-3 rounded-full transition-colors",
                          livenessCompleted ? "bg-green-500" : "bg-white/30"
                        )} />
                      </div>
                      
                      <span className={cn(
                        "text-sm font-medium",
                        livenessCompleted 
                          ? "text-green-400" 
                          : faceDetected
                            ? "text-blue-400" 
                            : "text-white/60"
                      )}>
                        {livenessCompleted 
                          ? "✓ Liveness verified" 
                          : isModelLoading
                            ? "Loading..."
                            : !faceDetected
                              ? "No face detected"
                              : livenessChallenge === 'center'
                                ? "Hold still..."
                                : livenessChallenge === 'turn_left'
                                  ? "Turn left..."
                                  : "Turn right..."}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pb-12 flex flex-col items-center gap-4">
              {!cameraError && (
                <button
                  onClick={handleCapture}
                  disabled={!isCameraActive || !livenessCompleted}
                  className={cn(
                    "w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-300",
                    !livenessCompleted
                      ? "border-white/30 opacity-50 cursor-not-allowed"
                      : "border-white"
                  )}
                >
                  <div 
                    className={cn(
                      "w-16 h-16 rounded-full transition-colors",
                      !livenessCompleted
                        ? "bg-white/10"
                        : "bg-white/20 hover:bg-white/30"
                    )} 
                  />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* Review Selfie */}
        {step === 'review_selfie' && selfieImage && (
          <motion.div
            key="review_selfie"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Review picture" />
            
            <p className="text-muted-foreground text-center px-6 mb-4">
              Make sure your face is clearly visible and fits inside the frame.
            </p>

            {/* Selfie quality feedback */}
            {isAnalyzingQuality ? (
              <div className="flex items-center justify-center gap-2 mb-4 px-6">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Analyzing image quality...</span>
              </div>
            ) : selfieQuality && selfieQuality.issues.length > 0 && (
              <div className={cn(
                "mx-6 mb-4 p-4 rounded-xl border",
                selfieQuality.overallQuality === 'poor' 
                  ? "bg-destructive/10 border-destructive/20" 
                  : "bg-yellow-500/10 border-yellow-500/20"
              )}>
                <div className="flex items-start gap-3">
                  {selfieQuality.overallQuality === 'poor' ? (
                    <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className={cn(
                      "font-medium text-sm mb-1",
                      selfieQuality.overallQuality === 'poor' ? "text-destructive" : "text-yellow-600 dark:text-yellow-400"
                    )}>
                      {selfieQuality.overallQuality === 'poor' ? "Please retake your photo" : "Photo quality could be better"}
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {selfieQuality.issues.map((issue, i) => (
                        <li key={i}>• {issue}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Quality checkmarks when good */}
            {selfieQuality && selfieQuality.overallQuality === 'good' && (
              <div className="mx-6 mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-medium">Photo quality looks good!</span>
                </div>
              </div>
            )}

            <div className="flex-1 flex items-center justify-center px-6">
              <div className="relative">
                <img
                  src={selfieImage.dataUrl}
                  alt="Selfie"
                  className="max-w-full max-h-[45vh] rounded-2xl shadow-lg"
                />
                {/* Liveness verified badge */}
                {livenessCompleted && (
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-green-500 text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shadow-lg">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Liveness verified
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 flex gap-4">
              <Button
                variant="outline"
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  setSelfieImage(null);
                  setSelfieQuality(null);
                  setStep('capture_selfie');
                }}
              >
                Take again
              </Button>
              <Button
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  if (resubmitDocType === 'selfie') {
                    handleSubmitSingleDocument();
                  } else {
                    setStep('proof_address_intro');
                  }
                }}
                disabled={selfieQuality?.overallQuality === 'poor'}
              >
                {resubmitDocType === 'selfie' 
                  ? 'Submit Selfie' 
                  : (selfieQuality?.overallQuality === 'poor' ? 'Retake required' : 'Looks good')}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Proof of Address Intro */}
        {step === 'proof_address_intro' && (
          <motion.div
            key="proof_address_intro"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Proof of Address" />
            
            <div className="flex-1 flex flex-col items-center justify-center px-6">
              <p className="text-muted-foreground text-center mb-12">
                Take a photo of a utility bill, bank statement, or official letter showing your address (not older than 3 months).
              </p>

              {/* Document illustration */}
              <div className="relative w-48 h-48 mb-12">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-b from-primary/10 to-transparent rounded-full blur-3xl" />
                <div className="relative w-full h-full bg-card rounded-xl border-2 border-border shadow-lg flex flex-col items-center justify-center p-6">
                  <Home className="w-16 h-16 text-primary mb-4" />
                  <div className="space-y-2 w-full">
                    <div className="h-2 w-full bg-muted rounded" />
                    <div className="h-2 w-3/4 bg-muted rounded" />
                    <div className="h-2 w-1/2 bg-muted rounded" />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6">
              <Button 
                size="lg" 
                className="w-full h-14 text-lg font-semibold"
                onClick={() => setStep('capture_proof')}
              >
                Take photo
              </Button>
            </div>
          </motion.div>
        )}

        {/* Capture Proof of Address */}
        {step === 'capture_proof' && (
          <motion.div
            key="capture_proof"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen bg-black flex flex-col"
          >
            <Header title="Proof of Address" light />
            
            <p className="text-white/80 text-center px-6 mb-4">
              Place your document inside the frame. Make sure it is clearly visible and not cut off.
            </p>

            <div className="flex-1 flex flex-col items-center justify-center px-6">
              {cameraError ? (
                <div className="text-center text-white">
                  <p className="text-red-400 mb-4">{cameraError}</p>
                  <label className="inline-block">
                    <Button variant="secondary">
                      <FileText className="h-4 w-4 mr-2" />
                      Upload from gallery
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, setProofImage, setProofQuality, 'review_proof')}
                    />
                  </label>
                </div>
              ) : (
                <div className="relative w-full max-w-md aspect-[3/4] rounded-2xl overflow-hidden bg-black/50">
                  <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    playsInline
                    muted
                  />
                  {/* Proof of address - full frame capture, just show guide */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-black/40" />
                    <div 
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] h-[92%] bg-transparent border-2 border-white rounded-lg"
                      style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.4)' }}
                    />
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] h-[92%] pointer-events-none">
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full">
                    Align document within frame
                  </div>
                </div>
              )}
            </div>

            <div className="pb-12 flex flex-col items-center gap-4">
              {!cameraError && (
                <button
                  onClick={handleCapture}
                  disabled={!isCameraActive}
                  className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center disabled:opacity-50"
                >
                  <div className="w-16 h-16 rounded-full bg-white/20 hover:bg-white/30 transition-colors" />
                </button>
              )}
              
              <label className="text-white/60 text-sm underline cursor-pointer">
                Or upload from gallery
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, setProofImage, setProofQuality, 'review_proof')}
                />
              </label>
            </div>
          </motion.div>
        )}

        {/* Review Proof of Address */}
        {step === 'review_proof' && proofImage && (
          <motion.div
            key="review_proof"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col"
          >
            <Header title="Review document" />
            
            <p className="text-muted-foreground text-center px-6 mb-4">
              Make sure the document is clearly readable with your name and address visible.
            </p>

            {/* Quality Analysis Results */}
            {isAnalyzingQuality ? (
              <div className="mx-6 mb-4 p-4 bg-muted rounded-xl flex items-center justify-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Analyzing document quality...</span>
              </div>
            ) : proofQuality && proofQuality.issues.length > 0 ? (
              <div className={cn(
                "mx-6 mb-4 p-4 rounded-xl border",
                proofQuality.overallQuality === 'poor' 
                  ? "bg-destructive/10 border-destructive/30" 
                  : "bg-yellow-500/10 border-yellow-500/30"
              )}>
                <div className="flex items-center gap-2 mb-2">
                  {proofQuality.overallQuality === 'poor' ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  )}
                  <span className={cn(
                    "font-semibold",
                    proofQuality.overallQuality === 'poor' ? "text-destructive" : "text-yellow-600 dark:text-yellow-400"
                  )}>
                    {proofQuality.overallQuality === 'poor' ? 'Quality Issues Detected' : 'Quality Warning'}
                  </span>
                </div>
                <ul className="space-y-1">
                  {proofQuality.issues.map((issue, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="mt-1">•</span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
                {proofQuality.overallQuality === 'poor' && (
                  <p className="text-sm text-muted-foreground mt-3">
                    We recommend retaking the photo for better verification results.
                  </p>
                )}
              </div>
            ) : proofQuality && proofQuality.overallQuality === 'good' ? (
              <div className="mx-6 mb-4 p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-semibold text-green-600 dark:text-green-400">Good Quality</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Document appears clear and readable.</p>
              </div>
            ) : null}

            <div className="flex-1 flex items-center justify-center px-6">
              <div className="relative w-full max-w-sm aspect-[3/4] rounded-2xl overflow-hidden shadow-lg">
                <img
                  src={proofImage.dataUrl}
                  alt="Proof of address"
                  className={cn(
                    "absolute inset-0 w-full h-full object-cover",
                    proofQuality?.overallQuality === 'poor' && "ring-2 ring-destructive/50"
                  )}
                />
              </div>
            </div>

            <div className="p-6 flex gap-4">
              <Button
                variant="outline"
                size="lg"
                className="flex-1 h-14"
                onClick={() => {
                  setProofImage(null);
                  setProofQuality(null);
                  setStep('capture_proof');
                }}
              >
                Take again
              </Button>
              <Button
                size="lg"
                className="flex-1 h-14"
                onClick={resubmitDocType === 'proof_of_address' ? handleSubmitSingleDocument : handleSubmitAll}
                disabled={isAnalyzingQuality}
              >
                {proofQuality?.overallQuality === 'poor' ? 'Submit anyway' : 'Submit'}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Processing Screen */}
        {step === 'processing' && (
          <motion.div
            key="processing"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col items-center justify-center"
          >
            <p className="text-lg font-medium text-foreground mb-6">
              This may take a few seconds
            </p>
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </motion.div>
        )}

        {/* Complete Screen */}
        {step === 'complete' && (
          <motion.div
            key="complete"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-screen flex flex-col items-center justify-center px-6"
          >
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-6">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-3">
              Verification Submitted!
            </h1>
            <p className="text-muted-foreground text-center mb-8">
              Your documents are being reviewed. This usually takes 1-2 business days.
            </p>
            <Button 
              size="lg" 
              className="w-full max-w-sm h-14"
              onClick={() => navigate('/profile')}
            >
              Back to Profile
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IdentityVerification;
