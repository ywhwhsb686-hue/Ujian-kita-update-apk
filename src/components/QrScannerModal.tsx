import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import jsQR from 'jsqr';
import { Camera, ImageUp, QrCode, X } from 'lucide-react';
import { AppStrings } from '../i18n/translations';

interface QrScannerModalProps {
  isOpen: boolean;
  t: AppStrings;
  onDetectedUrl: (decodedText: string) => void;
  onClose: () => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  isOpen,
  t,
  onDetectedUrl,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const stopCameraStream = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    const startScanner = async () => {
      setCameraState('starting');
      setErrorMsg(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setErrorMsg(t.qrCameraUnavailable);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setCameraState('active');

          const scanFrame = () => {
            if (cancelled || !videoRef.current || !canvasRef.current) return;
            const v = videoRef.current;
            if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
              const canvas = canvasRef.current;
              canvas.width = v.videoWidth;
              canvas.height = v.videoHeight;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imgData.data, imgData.width, imgData.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (code && code.data) {
                  stopCameraStream();
                  onDetectedUrl(code.data.trim());
                  return;
                }
              }
            }
            rafRef.current = requestAnimationFrame(scanFrame);
          };
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      } catch {
        if (!cancelled) {
          setCameraState('error');
          setErrorMsg(t.qrCameraError);
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, onDetectedUrl, t.qrCameraError, t.qrCameraUnavailable]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setErrorMsg(t.qrReadError);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code && code.data) {
          stopCameraStream();
          onDetectedUrl(code.data.trim());
        } else {
          setErrorMsg(t.qrNotFound);
        }
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setErrorMsg(t.qrReadError);
    };
    img.src = objectUrl;
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="qr-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1e2422]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="app-surface-elevated w-full max-w-lg p-6 text-[var(--text-primary)]"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft-tint)] flex items-center justify-center">
                  <QrCode className="w-5 h-5 text-[var(--accent-primary)]" />
                </div>
                <div>
                  <h2 id="qr-modal-title" className="theme-heading text-base font-semibold">
                    {t.qrTitle}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">{t.qrSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  onClose();
                }}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-tint)] transition-colors cursor-pointer"
                aria-label={t.closeBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#161c20] border border-[var(--divider-subtle)] flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`w-full h-full object-cover ${
                  cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                } transition-opacity duration-300`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {cameraState === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-[#e5e9e6] text-sm gap-2">
                  <Camera className="w-7 h-7 opacity-80" />
                  <span>{t.qrStarting}</span>
                </div>
              )}

              {cameraState === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-[#e5e9e6] gap-2">
                  <Camera className="w-8 h-8 text-[#9aa49f]" />
                  <p className="text-sm font-medium">{t.qrInactiveTitle}</p>
                  <p className="text-xs text-[#9aa49f] max-w-xs leading-relaxed">
                    {t.qrInactiveDesc}
                  </p>
                </div>
              )}

              {cameraState === 'active' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl border-2 border-white/85 shadow-[0_0_0_9999px_rgba(30,36,34,0.38)] relative overflow-hidden">
                    {!shouldReduceMotion && (
                      <motion.div
                        animate={{ y: [0, 190, 0] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="w-full h-0.5 bg-white/85"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="mt-3.5 rounded-xl bg-[var(--warning-bg)] border border-[var(--divider-subtle)] px-3.5 py-2.5 text-xs text-[var(--warning-text)]">
                {errorMsg}
              </div>
            )}

            <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="app-btn-secondary btn-press min-h-[44px] px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <ImageUp className="w-4 h-4 text-[var(--accent-secondary)]" />
                <span>{t.qrUploadBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  onClose();
                }}
                className="app-btn-primary btn-press min-h-[44px] px-4 rounded-xl text-sm font-medium cursor-pointer"
              >
                {t.closeBtn}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
