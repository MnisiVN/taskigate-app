import { useCallback, useEffect, useRef, useState } from "react";

interface FaceDetectionResult {
  hasFace: boolean;
  faceCount: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  normalizedPosition?: {
    centerX: number; // 0-1, where 0.5 is center
    centerY: number;
  };
}

type DetectorLike = {
  estimateFaces: (input: any, config?: any) => Promise<any[]>;
  dispose?: () => void;
};

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> => {
  let t: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        t = window.setTimeout(() => reject(new Error(`${label} timed out`)), timeoutMs);
      }),
    ]);
  } finally {
    if (t) window.clearTimeout(t);
  }
};

export const useFaceDetection = () => {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const detectorRef = useRef<DetectorLike | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;

    const loadModel = async () => {
      try {
        setIsModelLoading(true);
        setModelError(null);

        // Reset any previous detector before reloading.
        detectorRef.current?.dispose?.();
        detectorRef.current = null;

        // Dynamically import heavy deps so /kyc route loads fast and doesn’t get stuck in Suspense.
        const tf = await withTimeout(import("@tensorflow/tfjs"), 30000, "TensorFlow.js import");
        await withTimeout(tf.ready(), 30000, "TensorFlow.js init");

        const faceDetection = await withTimeout(
          import("@tensorflow-models/face-detection"),
          30000,
          "Face detection import"
        );

        // MediaPipeFaceDetector is generally the most accurate in-browser model.
        const model = faceDetection.SupportedModels.MediaPipeFaceDetector;
        const detectorConfig = {
          runtime: "tfjs",
          maxFaces: 1,
        } as const;

        const detector = await withTimeout(
          faceDetection.createDetector(model, detectorConfig as any),
          30000,
          "Face detector init"
        );

        if (cancelled) {
          detector.dispose?.();
          return;
        }

        detectorRef.current = detector as unknown as DetectorLike;
        setIsModelLoading(false);
      } catch (error) {
        console.error("Failed to load face detection model:", error);
        if (!cancelled) {
          setModelError("Face detection failed to load. Please refresh and try again.");
          setIsModelLoading(false);
        }
      }
    };

    loadModel();

    return () => {
      cancelled = true;
      detectorRef.current?.dispose?.();
      detectorRef.current = null;
    };
  }, [reloadKey]);

  const detectFaceFromVideo = useCallback(async (video: HTMLVideoElement): Promise<FaceDetectionResult> => {
    // Some mobile browsers rarely reach readyState === 4; >= 2 is enough to read frames.
    if (!detectorRef.current || video.readyState < 2) {
      return { hasFace: false, faceCount: 0 };
    }

    try {
      // Selfie camera often benefits from horizontal flip.
      const faces = await detectorRef.current.estimateFaces(video, { flipHorizontal: true });
      if (faces.length > 0) {
        const face = faces[0];
        const box = face.box;
        const videoWidth = video.videoWidth;
        const videoHeight = video.videoHeight;

        return {
          hasFace: true,
          faceCount: faces.length,
          boundingBox: {
            x: box.xMin,
            y: box.yMin,
            width: box.width,
            height: box.height,
          },
          normalizedPosition: {
            centerX: (box.xMin + box.width / 2) / videoWidth,
            centerY: (box.yMin + box.height / 2) / videoHeight,
          },
        };
      }
      return { hasFace: false, faceCount: 0 };
    } catch (error) {
      console.error("Face detection error:", error);
      return { hasFace: false, faceCount: 0 };
    }
  }, []);

  const detectFaceFromImage = useCallback(async (imageDataUrl: string): Promise<FaceDetectionResult> => {
    if (!detectorRef.current) {
      return { hasFace: false, faceCount: 0 };
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = async () => {
        try {
          const faces = await detectorRef.current!.estimateFaces(img, { flipHorizontal: false });
          if (faces.length > 0) {
            const face = faces[0];
            const box = face.box;

            resolve({
              hasFace: true,
              faceCount: faces.length,
              boundingBox: {
                x: box.xMin,
                y: box.yMin,
                width: box.width,
                height: box.height,
              },
              normalizedPosition: {
                centerX: (box.xMin + box.width / 2) / img.width,
                centerY: (box.yMin + box.height / 2) / img.height,
              },
            });
          } else {
            resolve({ hasFace: false, faceCount: 0 });
          }
        } catch (error) {
          console.error("Face detection from image error:", error);
          resolve({ hasFace: false, faceCount: 0 });
        }
      };

      img.onerror = () => {
        console.error("Failed to load image for face detection");
        resolve({ hasFace: false, faceCount: 0 });
      };

      img.src = imageDataUrl;
    });
  }, []);

  return {
    isModelLoading,
    modelError,
    reload,
    detectFaceFromVideo,
    detectFaceFromImage,
    isReady: !isModelLoading && !modelError && detectorRef.current !== null,
  };
};
