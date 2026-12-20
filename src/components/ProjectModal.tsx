import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Project } from '../data/portfolioData';
import { X, Cpu, CheckCircle2, Maximize2 } from 'lucide-react';
import { ProjectImage } from './ProjectImage';
import { ModelViewer3D } from './ModelViewer3D';
import { useLanguage } from '../context/LanguageContext';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; description: string } | null>(null);
  const { t, language } = useLanguage();

  useEffect(() => {
    setActiveImageIndex(0);
    setIsFullscreen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen((prev) => {
          if (prev) return false;
          onClose();
          return false;
        });
      }
    };
    if (project) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const allImages = [
    { url: project.images.hero, caption: `${project.title} - Main Key Render` },
    ...project.images.gallery
  ];

  const currentDisplayImage = allImages[activeImageIndex] || allImages[0];

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 md:p-6 lg:p-10 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-md cursor-pointer"
        onClick={onClose}
      />

      {/* Modal Dialog Window */}
      <div className="relative z-10 w-full max-w-6xl max-h-[92vh] bg-[#0c0e14] border border-white/15 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#08080a]">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff] text-xs font-mono-tech tracking-wider uppercase">
              {project.category}
            </span>
            <span className="text-gray-400 text-xs font-mono-tech hidden sm:inline">
              // PROJECT ID: {project.id.toUpperCase()}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close project modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-8">
          
          {/* Main Visual Display (Large Viewport) */}
          <div className="space-y-3">
            <div className="relative rounded-lg overflow-hidden border border-white/10 bg-[#050608] shadow-2xl">
              {(() => {
                const ytMatch = currentDisplayImage.url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                if (ytMatch) {
                  return (
                    <iframe
                      key={currentDisplayImage.url}
                      src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                      title={currentDisplayImage.caption}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full aspect-video max-h-[55vh] bg-black"
                    />
                  );
                }
                const ttMatch = currentDisplayImage.url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
                if (ttMatch) {
                  return (
                    <iframe
                      key={currentDisplayImage.url}
                      src={`https://www.tiktok.com/embed/v2/${ttMatch[1]}`}
                      title={currentDisplayImage.caption}
                      allow="encrypted-media;"
                      allowFullScreen
                      className="w-full aspect-video max-h-[55vh] bg-black"
                    />
                  );
                }
                const gdMatch = currentDisplayImage.url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
                if (gdMatch) {
                  return (
                    <iframe
                      key={currentDisplayImage.url}
                      src={`https://drive.google.com/file/d/${gdMatch[1]}/preview`}
                      title={currentDisplayImage.caption}
                      allow="autoplay"
                      allowFullScreen
                      className="w-full aspect-video max-h-[55vh] bg-black"
                    />
                  );
                }
                if (/\.(mp4|mkv)$/i.test(currentDisplayImage.url)) {
                  const videoSrc = currentDisplayImage.url.startsWith('/')
                    ? `${import.meta.env.BASE_URL}${currentDisplayImage.url.replace(/^\//, '')}`
                    : currentDisplayImage.url;
                  return (
                    <video
                      key={videoSrc}
                      src={videoSrc}
                      controls
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full max-h-[55vh] object-contain bg-black"
                    />
                  );
                }
                return (
                  <div
                    onClick={() => setIsFullscreen(true)}
                    className="relative cursor-zoom-in group"
                    title="Kliknij, aby powiększyć"
                  >
                    <ProjectImage
                      src={currentDisplayImage.url}
                      alt={currentDisplayImage.caption}
                      title={project.title}
                      category={project.category}
                      aspectRatio="wide"
                      className="w-full max-h-[55vh]"
                    />
                    <span className="absolute top-3 right-3 p-2 rounded-lg bg-black/60 border border-white/10 text-gray-300 group-hover:text-[#00e5ff] group-hover:border-[#00e5ff]/40 transition-colors">
                      <Maximize2 className="w-4 h-4" />
                    </span>
                  </div>
                );
              })()}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 flex items-center justify-between text-xs font-mono-tech text-gray-300 pointer-events-none">
                <span>{currentDisplayImage.caption}</span>
                <span className="text-[#00e5ff]">
                  [{activeImageIndex + 1} / {allImages.length}]
                </span>
              </div>
            </div>

            {/* Gallery Thumbnails Strip */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 pt-2">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative rounded-md overflow-hidden border transition-all duration-200 text-left aspect-video bg-[#12151d] cursor-pointer ${
                    activeImageIndex === idx
                      ? 'border-[#00e5ff] ring-2 ring-[#00e5ff]/40 scale-[1.02]'
                      : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/30'
                  }`}
                >
                  {(() => {
                    const ytMatch = img.url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                    if (ytMatch) {
                      const rawThumb = (img as { thumbnail?: string }).thumbnail;
                      const thumbSrc = rawThumb
                        ? (rawThumb.startsWith('/') ? `${import.meta.env.BASE_URL}${rawThumb.replace(/^\//, '')}` : rawThumb)
                        : `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
                      return (
                        <div className="relative w-full h-full bg-black flex items-center justify-center">
                          <img
                            src={thumbSrc}
                            alt={img.caption}
                            className="w-full h-full object-cover opacity-80"
                          />
                          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono-tech font-bold text-[#00e5ff] bg-black/40">
                            ▶ YOUTUBE
                          </span>
                        </div>
                      );
                    }
                    const ttMatch = img.url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
                    if (ttMatch) {
                      return (
                        <div className="relative w-full h-full bg-[#0d1117] flex items-center justify-center">
                          <span className="text-[10px] font-mono-tech font-bold text-[#00e5ff]">
                            ▶ TIKTOK
                          </span>
                        </div>
                      );
                    }
                    const gdMatch = img.url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
                    if (gdMatch) {
                      return (
                        <div className="relative w-full h-full bg-[#0d1117] flex items-center justify-center">
                          <span className="text-[10px] font-mono-tech font-bold text-[#00e5ff]">
                            ▶ DRIVE
                          </span>
                        </div>
                      );
                    }
                    if (/\.(mp4|mkv)$/i.test(img.url)) {
                      const thumbVideoSrc = img.url.startsWith('/')
                        ? `${import.meta.env.BASE_URL}${img.url.replace(/^\//, '')}`
                        : img.url;
                      return (
                        <div className="relative w-full h-full bg-black flex items-center justify-center">
                          <video
                            src={thumbVideoSrc}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover opacity-80"
                          />
                          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono-tech font-bold text-[#00e5ff] bg-black/40">
                            ▶ VIDEO
                          </span>
                        </div>
                      );
                    }
                    return (
                      <ProjectImage
                        src={img.url}
                        alt={img.caption}
                        title={project.title}
                        category=""
                        aspectRatio="video"
                        className="w-full h-full"
                      />
                    );
                  })()}
                </button>
              ))}
            </div>
          </div>

          {project.models3d && project.models3d.length > 0 && (
            <div className="pt-4 border-t border-white/10">
              <ModelViewer3D models={project.models3d} />
            </div>
          )}

          {project.characterAnimations && project.characterAnimations.length > 0 && (
            <div className="pt-4 border-t border-white/10 space-y-4">
              <h3 className="text-xs font-mono-tech uppercase tracking-widest text-[#00e5ff] font-semibold">
                {language === 'pl' ? 'Animacje głównej postaci' : 'Main Character Animations'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {project.characterAnimations.map((anim, idx) => {
                  const resolvedSrc = anim.url.startsWith('/')
                    ? `${import.meta.env.BASE_URL}${anim.url.replace(/^\//, '')}`
                    : anim.url;
                  return (
                    <div
                      key={idx}
                      className="rounded-lg overflow-hidden border border-white/10 bg-[#0a0c10] flex flex-col"
                    >
                      <video
                        src={resolvedSrc}
                        controls
                        loop
                        muted
                        playsInline
                        className="w-full aspect-video bg-black object-contain"
                      />
                      <div className="p-4 space-y-1">
                        <h4 className="text-sm font-semibold text-white">{anim.title}</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">{anim.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {project.environmentShowcase && project.environmentShowcase.length > 0 && (
            <div className="pt-4 border-t border-white/10 space-y-4">
              <h3 className="text-xs font-mono-tech uppercase tracking-widest text-[#00e5ff] font-semibold">
                {language === 'pl' ? 'Modele Environmentu 3D' : '3D Environment Models'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {project.environmentShowcase.map((item, idx) => {
                  const resolvedSrc = item.url.startsWith('/')
                    ? `${import.meta.env.BASE_URL}${item.url.replace(/^\//, '')}`
                    : item.url;
                  return (
                    <div
                      key={idx}
                      className="rounded-lg overflow-hidden border border-white/10 bg-[#0a0c10] flex flex-col group"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxImage({ src: resolvedSrc, title: item.title, description: item.description })}
                        className="relative w-full aspect-video bg-black overflow-hidden cursor-zoom-in"
                      >
                        {item.url.endsWith('.mp4') ? (
                          <video
                            src={resolvedSrc}
                            muted
                            playsInline
                            preload="metadata"
                            onLoadedMetadata={(e) => {
                              e.currentTarget.currentTime = 3;
                            }}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={resolvedSrc}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        <span className="absolute top-2 right-2 p-1.5 rounded bg-black/60 border border-white/10 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </button>
                      <div className="p-4 space-y-1">
                        <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Project Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-white/10">
            
          {/* Left Column: Title, Narrative & Scope */}
            <div className="lg:col-span-8 space-y-6">
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white uppercase tracking-tight">
                  {project.title}
                </h2>
                <p className="text-base text-[#00e5ff] font-mono-tech mt-1">
                  {project.subtitle}
                </p>
              </div>

              {/* Summary / Context */}
              <div className="space-y-3 text-gray-300 text-sm md:text-base leading-relaxed">
                {project.description.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>

              {/* Responsibilities */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-mono-tech uppercase tracking-wider text-white font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00e5ff]" />
                  {t('portfolio.responsibilities')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {project.responsibilities.map((resp, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 text-xs md:text-sm text-gray-300 p-2.5 rounded bg-white/[0.02] border border-white/5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff] mt-1.5 shrink-0" />
                      <span>{resp}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Metadata & Tools */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Context / Client info */}
              <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3">
                <div className="text-xs font-mono-tech text-gray-400 uppercase tracking-wider">
                  {t('portfolio.context')}
                </div>
                <div className="text-sm font-semibold text-white">
                  {project.clientOrContext}
                </div>
                <div className="pt-2 border-t border-white/5 flex flex-wrap gap-1.5">
                  {project.roles.map((role, rIdx) => (
                    <span
                      key={rIdx}
                      className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-xs font-mono-tech text-gray-300"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>

              {/* Tools & Software Stack */}
              <div className="p-4 rounded-lg bg-white/[0.03] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tech text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#00e5ff]" />
                    {t('portfolio.tools')}
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono-tech">Editable in data</span>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {project.tools.map((tool, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2.5 py-1 rounded bg-[#00e5ff]/10 border border-[#00e5ff]/25 text-white text-xs font-mono-tech tracking-wide"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#08080a] flex items-center justify-between text-xs font-mono-tech text-gray-400">
          <span>MICHAŁ MOLENDA // PORTFOLIO SHOWCASE</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            Close Viewer (Esc)
          </button>
        </div>

      </div>

      {isFullscreen && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsFullscreen(false)}
        >
          <button
            onClick={() => setIsFullscreen(false)}
            className="absolute top-4 right-4 p-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Zamknij pełny ekran"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={
              currentDisplayImage.url.startsWith('/')
                ? `${import.meta.env.BASE_URL}${currentDisplayImage.url.replace(/^\//, '')}`
                : currentDisplayImage.url
            }
            alt={currentDisplayImage.caption}
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          {lightboxImage.src.endsWith('.mp4') ? (
            <video
              src={lightboxImage.src}
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => {
                e.currentTarget.currentTime = 3;
              }}
              className="max-w-full max-h-[82vh] object-contain rounded-lg border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="max-w-full max-h-[82vh] object-contain rounded-lg border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          )}
          <div className="mt-4 text-center max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <h4 className="text-base font-semibold text-white">{lightboxImage.title}</h4>
            <p className="text-sm text-slate-400 mt-1">{lightboxImage.description}</p>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
