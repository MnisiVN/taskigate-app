import { useState, useEffect, useRef, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceDetection from '@tensorflow-models/face-detection';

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

export const useFaceDetection = () => {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);
  const detectorRef = useRef<faceDetection.FaceDetector | null>(null);

  // Initialize the face detector
  useEffect(() => {
    const loadModel = async () => {
      try {
        setIsModelLoading(true);
        setModelError(null);

        // Wait for TensorFlow.js to be ready
        await tf.ready();
        console.log('TensorFlow.js backend:', tf.getBackend());

        // Create the face detector using MediaPipe model (works well in browser)
        const model = faceDetection.SupportedModels.MediaPipeFaceDetector;
        const detectorConfig: faceDetection.MediaPipeFaceDetectorTfjsModelConfig = {
          runtime: 'tfjs',
          maxFaces: 1,
        };

        detectorRef.current = await faceDetection.createDetector(model, detectorConfig);
        console.log('Face detection model loaded successfully');
        setIsModelLoading(false);
      } catch (error) {
        console.error('Failed to load face detection model:', error);
        setModelError('Failed to load face detection model');
        setIsModelLoading(false);
      }
    };

    loadModel();

    return () => {
      // Cleanup
      if (detectorRef.current) {
        detectorRef.current.dispose?.();
        detectorRef.current = null;
      }
    };
  }, []);

  // Detect faces in a video element
  const detectFaceFromVideo = useCallback(async (
    video: HTMLVideoElement
  ): Promise<FaceDetectionResult> => {
    if (!detectorRef.current || video.readyState !== 4) {
      return { hasFace: false, faceCount: 0 };
    }

    try {
      const faces = await detectorRef.current.estimateFaces(video, {
        flipHorizontal: false,
      });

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
      console.error('Face detection error:', error);
      return { hasFace: false, faceCount: 0 };
    }
  }, []);

  // Detect faces in an image (for selfie quality validation)
  const detectFaceFromImage = useCallback(async (
    imageDataUrl: string
  ): Promise<FaceDetectionResult> => {
    if (!detectorRef.current) {
      return { hasFace: false, faceCount: 0 };
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = async () => {
        try {
          const faces = await detectorRef.current!.estimateFaces(img, {
            flipHorizontal: false,
          });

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
          console.error('Face detection from image error:', error);
          resolve({ hasFace: false, faceCount: 0 });
        }
      };

      img.onerror = () => {
        console.error('Failed to load image for face detection');
        resolve({ hasFace: false, faceCount: 0 });
      };

      img.src = imageDataUrl;
    });
  }, []);

  return {
    isModelLoading,
    modelError,
    detectFaceFromVideo,
    detectFaceFromImage,
    isReady: !isModelLoading && !modelError && detectorRef.current !== null,
  };
};
