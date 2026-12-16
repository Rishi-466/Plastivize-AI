import React, { useState, useRef, useEffect } from 'react';
import { getReuseIdeas } from '../services/content';
import { describe, scanPhoto, UnreadablePhotoError, type ScanResult } from '../services/classifier';
import { recordScanFeedback } from '../services/feedback';
import { RESIN_CODES, RESINS, resinLabel, type ResinCode } from '../data/resins';
import type { PlasticClassification, ReuseIdea } from '../types';
import Card from './common/Card';
import Button from './common/Button';
import { AnalysisIcon, CarbonIcon, ClockIcon, RecycleIcon, TargetIcon, LightbulbIcon, ChevronRightIcon } from './icons/FeatureIcons';
import SkeletonLoader from './common/SkeletonLoader';
import { useToast } from '../contexts/ToastContext';
import { useUserData } from '../contexts/UserDataContext';
import { View } from '../App';
import ViewHeader from './common/ViewHeader';
import ProgressBar from './common/ProgressBar';
import DIYTutorialModal from './common/DIYTutorialModal';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from '../hooks/useTranslation';

interface ScannerProps {
  navigateTo: (view: View) => void;
  onBack: () => void;
}

const Scanner: React.FC<ScannerProps> = ({ navigateTo, onBack }) => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [classification, setClassification] = useState<PlasticClassification | null>(null);
  const [reuseIdeas, setReuseIdeas] = useState<ReuseIdea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The photo on screen now: an answer that arrives for an earlier one is dropped.
  const currentFile = useRef<File | null>(null);

  const [selectedIdea, setSelectedIdea] = useState<ReuseIdea | null>(null);
  // The photo model's answer; when it is not sure, the person picks the type (saved as feedback on this device).
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [needsPick, setNeedsPick] = useState(false);
  const [showAllTypes, setShowAllTypes] = useState(false);
  const [confidenceLabel, setConfidenceLabel] = useState('');
  // A photo alone cannot settle the plastic type, so a result stays "Probably ..." until the person checks the number.
  const [confirmed, setConfirmed] = useState(false);

  const { addToast } = useToast();
  const { addScanResult, correctScan } = useUserData();
  const { language } = useLanguage();
  const { t } = useTranslation();

  const cleanupCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (isCameraOpen) {
      // mediaDevices does not exist on plain http pages; the camera can also be closed before it starts.
      (async () => navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }))()
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          } else {
            stream.getTracks().forEach(track => track.stop());
          }
        })
        .catch(err => {
          console.error("Error accessing camera:", err);
          setError("Could not access camera. Please check permissions.");
          addToast({ type: 'error', title: 'Camera Error', message: 'Could not access camera. Please check permissions.' });
          setIsCameraOpen(false);
        });
    } else {
      cleanupCamera();
    }
    return cleanupCamera;
  }, [isCameraOpen]);
  
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  useEffect(() => () => { currentFile.current = null; }, []);

  const resetState = () => {
      currentFile.current = null;
      setImageFile(null);
      setPreviewUrl(null);
      setClassification(null);
      setReuseIdeas([]);
      setError(null);
      setIsLoading(false);
      setScan(null);
      setConfirmed(false);
      setNeedsPick(false);
      setShowAllTypes(false);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // so the same photo can be picked again
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      resetState();
      setError('This is not a photo. Please choose an image, such as a JPG or PNG.');
      return;
    }
    setFileAndPreview(file);
  };
  
  const setFileAndPreview = (file: File) => {
    resetState();
    currentFile.current = file;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
      canvas.toBlob(blob => {
        if (blob) {
          const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
          setFileAndPreview(file);
        }
        setIsCameraOpen(false);
      }, 'image/jpeg');
    }
  };

  const handleSubmit = async () => {
    if (!imageFile) {
      setError("Please select an image first.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setConfirmed(false);
    setClassification(null);
    setReuseIdeas([]);

    let result: ScanResult;
    try {
      result = await scanPhoto(imageFile);
    } catch (err) {
      console.error('Scan failed:', err);
      if (currentFile.current !== imageFile) return;
      const badPhoto = err instanceof UnreadablePhotoError;
      setError(badPhoto ? "We couldn't read this photo. Please try another image, such as a JPG or PNG." : 'The scanner could not start. The first scan needs an internet connection; please try again.');
      addToast({ type: 'error', title: 'Analysis Failed', message: badPhoto ? 'Could not read the photo. Try another image.' : 'The scanner could not start.' });
      setIsLoading(false);
      return;
    }
    if (currentFile.current !== imageFile) return;
    setScan(result);
    setIsLoading(false);
    if (result.sure) {
      await showResult(result.code, result.confidenceScore >= 0.8 ? 'High' : 'Good', result.confidenceScore);
    } else {
      setNeedsPick(true);
    }
  };

  const showResult = async (code: ResinCode, label: string, confidence: number) => {
    const result = describe(code, confidence);
    const newPoints = addScanResult(result);
    setClassification(result);
    setConfidenceLabel(label);
    setNeedsPick(false);
    setShowAllTypes(false);
    addToast({ type: 'success', title: 'Analysis Complete!', message: `You've earned ${newPoints} Eco-Points.` });
    setReuseIdeas(await getReuseIdeas(code, language));
  };

  // The person picked or corrected the type: keep their answer (image features only, never the photo) for retraining.
  const handlePick = async (code: ResinCode) => {
    setConfirmed(true);
    if (scan) recordScanFeedback(scan, code).catch(err => console.error('Could not save feedback:', err));
    if (classification) {
      const corrected = describe(code, classification.confidenceScore);
      setClassification(corrected);
      correctScan(corrected.plasticType);
      setConfidenceLabel(code === scan?.code ? 'You confirmed this' : 'You chose this');
      setShowAllTypes(false);
      setReuseIdeas(await getReuseIdeas(code, language));
      addToast({ type: 'success', title: 'Thanks!', message: 'Your answer is saved on this device.' });
    } else {
      await showResult(code, 'You chose this', scan?.confidenceScore ?? 0);
    }
  };

  const TypeButton: React.FC<{ code: ResinCode }> = ({ code }) => (
    <button
      onClick={() => handlePick(code)}
      className="w-full text-left p-3 rounded-lg border-2 border-gray-200 bg-white hover:border-brand-green transition-colors"
    >
      <span className="font-bold text-brand-text">{RESINS[code].icon} {resinLabel(code)}</span>
      <span className="block text-xs text-brand-text-light mt-1">{RESINS[code].examples}</span>
    </button>
  );

  const renderTypePicker = (codes: ResinCode[]) => (
    <div className="space-y-2">
      {codes.map(code => <TypeButton key={code} code={code} />)}
      {!showAllTypes && codes.length < RESIN_CODES.length && (
        <button onClick={() => setShowAllTypes(true)} className="text-sm font-bold text-brand-green hover:text-brand-green-dark">
          Something else
        </button>
      )}
    </div>
  );

  const triggerFileSelect = () => fileInputRef.current?.click();
  
  const handleViewTutorial = (idea: ReuseIdea) => {
    setSelectedIdea(idea);
  };

  const InfoRow: React.FC<{ label: string; value: string | number; icon: React.ReactNode }> = ({ label, value, icon }) => (
    <div className="flex justify-between items-center py-3 border-b border-gray-100 last:border-b-0">
      <div className="flex items-center">
        <span className="text-brand-green mr-3">{icon}</span>
        <span className="text-sm font-medium text-brand-text-light">{label}</span>
      </div>
      <span className="text-sm font-semibold text-brand-text text-right">{value}</span>
    </div>
  );

  const renderSkeleton = () => (
    <div className="space-y-6">
      <Card>
        <SkeletonLoader className="h-6 w-3/4 mx-auto mb-4" />
        <div className="space-y-2">
          <SkeletonLoader className="h-8 w-full" />
          <SkeletonLoader className="h-8 w-full" />
          <SkeletonLoader className="h-8 w-full" />
        </div>
      </Card>
      <Card>
        <SkeletonLoader className="h-6 w-1/2 mx-auto mb-4" />
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => <div key={i} className="flex items-start"><SkeletonLoader className="h-8 w-8 rounded-full flex-shrink-0" /><div className="ml-4 w-full"><SkeletonLoader className="h-5 w-1/3 mb-2" /><SkeletonLoader className="h-4 w-full" /></div></div>)}
        </div>
      </Card>
    </div>
  );

  if (isCameraOpen) {
    return (
      <div className="space-y-4 max-w-lg mx-auto">
        <Card>
          <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover"></video>
            <canvas ref={canvasRef} className="hidden"></canvas>
          </div>
          <p className="text-xs text-center text-brand-text-light mt-2">Point your camera at a plastic item.</p>
        </Card>
        <div className="flex space-x-2">
          <Button onClick={handleCapture} className="flex-grow">Capture</Button>
          <Button onClick={() => setIsCameraOpen(false)} className="bg-gray-600 hover:bg-gray-700 flex-shrink-0 w-24">{t('cancel')}</Button>
        </div>
      </div>
    );
  }
  
  if (classification) {
    return (
        <>
          {selectedIdea && (
            <DIYTutorialModal 
              idea={selectedIdea} 
              plasticType={classification.plasticType}
              onClose={() => setSelectedIdea(null)} 
            />
          )}
          <div className="animate-view-fade-in">
            <ViewHeader title={t('analysisResults')} onBack={onBack} />
            <div className="md:grid md:grid-cols-2 md:gap-8 items-start">
              <div className="space-y-6">
                 <Card>
                    <img src={previewUrl!} alt="Scanned item" className="w-full rounded-lg shadow-md mb-4" />
                  </Card>
              </div>
              <div className="space-y-6 mt-6 md:mt-0">
                  <Card>
                      <h3 className="text-md font-bold text-brand-text mb-3 text-center">{t('analysisResults')}</h3>
                      <InfoRow icon={<AnalysisIcon />} label={t('plasticType')} value={confirmed ? classification.plasticType : `Probably ${classification.plasticType}`} />
                      <InfoRow icon={<RecycleIcon />} label={t('recyclability')} value={classification.recyclability} />
                      <InfoRow icon={<ClockIcon />} label={t('decompositionTime')} value={classification.decompositionTime} />
                      <InfoRow icon={<CarbonIcon />} label={t('carbonImpact')} value={classification.carbonImpact} />
                      <InfoRow icon={<TargetIcon />} label={t('confidence')} value={confidenceLabel} />
                      <div className="pt-3 text-center">
                        {!showAllTypes && !confirmed && scan && (
                          <div className="mb-3">
                            <p className="text-sm text-brand-text-light mb-2">Please check the recycling triangle on the item. Does it say {RESINS[scan.code].number}?</p>
                            <button onClick={() => handlePick(scan.code)} className="text-sm font-bold text-white bg-brand-green px-4 py-2 rounded-lg">
                              Yes, it says {RESINS[scan.code].number}
                            </button>
                          </div>
                        )}
                        {!showAllTypes ? (
                          <button onClick={() => setShowAllTypes(true)} className="text-sm font-bold text-brand-green hover:text-brand-green-dark">
                            Not right? Tell us what it is
                          </button>
                        ) : (
                          <div className="text-left mt-2">
                            <p className="text-sm text-brand-text-light mb-2">Tip: look for the number inside the recycling triangle on the item.</p>
                            {renderTypePicker(RESIN_CODES)}
                          </div>
                        )}
                      </div>
                  </Card>

                  {reuseIdeas.length > 0 && (
                      <Card>
                      <h3 className="text-md font-bold text-brand-text mb-3 text-center">{t('reuseIdeas')}</h3>
                      <ul className="space-y-4">
                          {reuseIdeas.map((idea, index) => (
                          <li key={index} className="flex items-start">
                              <div className="flex-shrink-0">
                              <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-brand-green-light text-white">
                                  <LightbulbIcon />
                              </span>
                              </div>
                              <div className="ml-4">
                              <p className="font-semibold text-brand-green-dark">{idea.title}</p>
                              <p className="text-sm text-brand-text-light mt-1">{idea.description}</p>
                              <button 
                                onClick={() => handleViewTutorial(idea)}
                                className="text-sm font-bold text-brand-green hover:text-brand-green-dark mt-2"
                              >
                                {t('viewDIYTutorial')}
                              </button>
                              </div>
                          </li>
                          ))}
                      </ul>
                      </Card>
                  )}
              </div>
            </div>
             <div className="flex space-x-2 mt-6 max-w-lg mx-auto">
                <Button onClick={resetState}>{t('scanAnotherItem')}</Button>
                <Button onClick={() => navigateTo('dashboard')} className="bg-gray-600 hover:bg-gray-700">{t('viewDashboard')}</Button>
            </div>
          </div>
        </>
    )
  }

  return (
    <div>
      <ViewHeader title={t('scanner_title')} onBack={onBack} />
      <div className="space-y-6 max-w-lg mx-auto">
        <Card className="animate-fade-in-up">
          <div className="text-center">
            <h2 className="text-lg font-bold text-brand-text mb-2">{t('scanner_subtitle')}</h2>
            <p className="text-sm text-brand-text-light mb-4">{t('scanner_desc')}</p>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" ref={fileInputRef} />
            <div className="flex space-x-2">
              <Button onClick={() => setIsCameraOpen(true)} className="flex-grow">{t('openCamera')}</Button>
              <Button onClick={triggerFileSelect} className="flex-grow bg-brand-green-light hover:bg-brand-green !text-brand-text font-semibold">
                {imageFile ? t('changeImage') : t('uploadImage')}
              </Button>
            </div>
            {previewUrl && (
              <div className="mt-4">
                <img src={previewUrl} alt="Preview" className="mx-auto rounded-lg max-h-48 shadow-md" />
              </div>
            )}
          </div>
        </Card>

        <Card 
            onClick={() => navigateTo('community')}
            className="cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group animate-fade-in-up"
            style={{animationDelay: '100ms'}}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-green">Community Challenge</p>
                <h4 className="text-md font-bold text-brand-text mt-1">City-Wide PET Bottle Drive</h4>
              </div>
              <div className="text-gray-300 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-brand-green">
                <ChevronRightIcon />
              </div>
            </div>
            <p className="text-sm text-brand-text-light mt-2">Example challenge with sample numbers: collect 10,000 PET bottles.</p>
            <div className="mt-3">
                <ProgressBar progress={45} />
                <div className="flex justify-between text-xs text-brand-text-light mt-1">
                    <span>Progress</span>
                    <span className="font-semibold">4,500 / 10,000</span>
                </div>
            </div>
        </Card>

        {needsPick && scan && !isLoading && (
          <div ref={el => { if (el && !showAllTypes) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
          <Card className="animate-fade-in-up">
            <h3 className="text-md font-bold text-brand-text mb-1 text-center">We're not completely sure</h3>
            <p className="text-sm text-brand-text-light mb-4 text-center">Which one is it? Look for the number inside the recycling triangle on the item. Your answer is saved on this device.</p>
            {renderTypePicker(showAllTypes ? RESIN_CODES : scan.candidates.slice(0, 2).map(c => c.code))}
          </Card>
          </div>
        )}

        {imageFile && !needsPick && (
          <div className="text-center animate-fade-in-up" style={{animationDelay: '200ms'}}>
            <Button onClick={handleSubmit} isLoading={isLoading} disabled={isLoading}>
              {t('analyzePlastic')}
            </Button>
          </div>
        )}

        {isLoading && renderSkeleton()}
        {error && !isLoading && <p className="text-red-500 text-center font-medium p-4 bg-red-50 rounded-lg">{error}</p>}
      </div>
    </div>
  );
};

export default Scanner;