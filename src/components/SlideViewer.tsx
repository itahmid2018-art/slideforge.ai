import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Image as ImageIcon, Sparkles, Layout, MessageSquare, AlertCircle } from 'lucide-react';
import { SlideParsed, SlideTemplate } from '../types';
import { SLIDE_TEMPLATES } from '../utils';

interface SlideViewerProps {
  slides: SlideParsed[];
  template: SlideTemplate;
  onSelectTemplate: (templateId: string) => void;
  onGenerateImageForSlide: (slideIdx: number, stylePreset: string) => void;
  isGeneratingImage: boolean;
  activeSlideIdx: number;
  setActiveSlideIdx: (idx: number) => void;
  onExportPPTX: () => void;
  userTier: string;
  appTheme?: 'light' | 'dark';
}

export default function SlideViewer({
  slides,
  template,
  onSelectTemplate,
  onGenerateImageForSlide,
  isGeneratingImage,
  activeSlideIdx,
  setActiveSlideIdx,
  onExportPPTX,
  userTier,
  appTheme = 'light'
}: SlideViewerProps) {
  const [showNotes, setShowNotes] = useState(false);
  const [stylePreset, setStylePreset] = useState('Professional Corporate');

  if (slides.length === 0) {
    return (
      <div className={`h-full flex flex-col items-center justify-center text-center p-8 rounded-2xl border transition-colors duration-200 ${
        appTheme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <AlertCircle className="h-10 w-10 text-slate-400 mb-3" />
        <h4 className={`text-sm font-bold ${appTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>No Slides Parsed</h4>
        <p className={`text-xs max-w-xs mt-1 leading-relaxed ${appTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
          Type or modify the markdown text in the editor on the left. Slide structures will automatically generate here in real-time.
        </p>
      </div>
    );
  }

  const activeSlide = slides[activeSlideIdx] || slides[0];
  const theme = template.theme;

  const stylePresets = [
    'Professional Corporate',
    'Modern Minimal',
    'Creative Colorful',
    'Technical/Data-driven'
  ];

  const handleNext = () => {
    if (activeSlideIdx < slides.length - 1) {
      setActiveSlideIdx(activeSlideIdx + 1);
    }
  };

  const handlePrev = () => {
    if (activeSlideIdx > 0) {
      setActiveSlideIdx(activeSlideIdx - 1);
    }
  };

  // Render Slide Contents based on detected slide type
  const renderSlideBody = () => {
    switch (activeSlide.type) {
      case 'title':
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 relative">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight" style={{ color: theme.primaryColor, fontFamily: theme.fontFamily }}>
              {activeSlide.title}
            </h2>
            {activeSlide.content && (
              <p className="text-sm md:text-lg mt-4 max-w-xl opacity-85 leading-relaxed" style={{ color: theme.textColor }}>
                {activeSlide.content}
              </p>
            )}
            <div className="h-1 w-20 mt-8 rounded" style={{ backgroundColor: theme.accentColor }} />
          </div>
        );

      case 'code':
        return (
          <div className="flex flex-col justify-between h-full p-6">
            <h3 className="text-xl md:text-2xl font-bold tracking-tight mb-2" style={{ color: theme.primaryColor, fontFamily: theme.fontFamily }}>
              {activeSlide.title}
            </h3>
            <div className="flex-1 bg-slate-950 rounded-xl p-4 font-mono text-xs text-indigo-300 overflow-auto border border-slate-800 select-all">
              <span className="text-slate-600 select-none block text-[10px] mb-2">// Markdown Code Snippet Block</span>
              <pre>{activeSlide.code?.code}</pre>
            </div>
          </div>
        );

      case 'table':
        return (
          <div className="flex flex-col justify-between h-full p-6">
            <h3 className="text-xl md:text-2xl font-bold tracking-tight mb-4" style={{ color: theme.primaryColor, fontFamily: theme.fontFamily }}>
              {activeSlide.title}
            </h3>
            <div className="flex-1 overflow-auto rounded-xl border border-slate-200 shadow-sm bg-white">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="text-[10px] uppercase font-extrabold text-white" style={{ backgroundColor: theme.primaryColor }}>
                  <tr>
                    {activeSlide.table?.headers.map((h, i) => (
                      <th key={i} className="p-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSlide.table?.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/40">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="p-3 font-medium">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'image-left':
      case 'image-right':
        const isLeft = activeSlide.type === 'image-left';
        return (
          <div className={`flex flex-col md:flex-row h-full p-6 gap-6 ${isLeft ? '' : 'md:flex-row-reverse'}`}>
            {/* Visual Container */}
            <div className="w-full md:w-1/2 rounded-xl bg-slate-100 border border-slate-200 relative overflow-hidden flex flex-col justify-center items-center group shadow-sm aspect-video md:aspect-auto">
              {activeSlide.imageUrl ? (
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.imagePrompt || activeSlide.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <div className="text-center p-4">
                  <ImageIcon className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-[11px] font-bold text-slate-600">Contextual AI Image</p>
                  <p className="text-[9px] text-slate-400 mt-1 max-w-[200px] mx-auto leading-relaxed italic">
                    {activeSlide.imagePrompt ? `"${activeSlide.imagePrompt}"` : "Click 'Generate AI Image' above to render graphics."}
                  </p>
                </div>
              )}
              {isGeneratingImage && (
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white space-y-2 z-10">
                  <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <p className="text-[9px] font-mono tracking-widest uppercase">Rendering AI visual...</p>
                </div>
              )}
            </div>

            {/* Bullets / Text Content */}
            <div className="w-full md:w-1/2 flex flex-col justify-center">
              <h3 className="text-xl md:text-2xl font-bold tracking-tight mb-3" style={{ color: theme.primaryColor, fontFamily: theme.fontFamily }}>
                {activeSlide.title}
              </h3>
              {activeSlide.content && (
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{activeSlide.content}</p>
              )}
              {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                <ul className="space-y-2 text-xs text-slate-700">
                  {activeSlide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: theme.accentColor }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );

      case 'quote':
        return (
          <div className="flex flex-col justify-center items-center h-full text-center p-8 relative">
            <span className="text-6xl font-serif leading-none select-none opacity-20 absolute -top-2 left-6" style={{ color: theme.accentColor }}>“</span>
            <blockquote className="text-lg md:text-2xl italic leading-relaxed max-w-xl font-serif text-slate-800">
              {activeSlide.content}
            </blockquote>
            <div className="h-0.5 w-12 mt-6" style={{ backgroundColor: theme.accentColor }} />
            <cite className="text-xs font-mono uppercase tracking-wider text-slate-400 mt-3 block">{activeSlide.title}</cite>
          </div>
        );

      default:
        // Standard Content Slide (Text & Bullets)
        return (
          <div className="flex flex-col justify-between h-full p-6">
            <div>
              <h3 className="text-xl md:text-2xl font-bold tracking-tight mb-4" style={{ color: theme.primaryColor, fontFamily: theme.fontFamily }}>
                {activeSlide.title}
              </h3>
              {activeSlide.content && (
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{activeSlide.content}</p>
              )}
              {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                <ul className="space-y-2.5 text-xs text-slate-700">
                  {activeSlide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: theme.accentColor }} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-3 flex justify-between">
              <span>{template.name} preset</span>
              <span>SlideForge AI layout engine</span>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Control Actions Ribbon */}
      <div className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border transition-all duration-200 ${
        appTheme === 'dark'
          ? 'bg-slate-900 border-slate-800 shadow-none ring-1 ring-slate-800/50'
          : 'bg-white border-slate-200/80 shadow-sm ring-1 ring-slate-100/50'
      }`}>
        {/* Template Quick Select dropdown */}
        <div className="flex items-center gap-2.5">
          <Layout className="h-4 w-4 text-slate-400" />
          <select
            value={template.id}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className={`text-xs font-bold border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors duration-200 ${
              appTheme === 'dark'
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {SLIDE_TEMPLATES.map(t => (
              <option key={t.id} value={t.id}>
                Theme: {t.name} {t.tier !== 'free' ? `(${t.tier.toUpperCase()})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* AI image generation controllers */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <select
            value={stylePreset}
            onChange={(e) => setStylePreset(e.target.value)}
            className={`text-xs font-bold border rounded-xl px-4 py-2.5 focus:outline-none transition-colors duration-200 ${
              appTheme === 'dark'
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {stylePresets.map(preset => (
              <option key={preset} value={preset}>{preset}</option>
            ))}
          </select>

          <button
            onClick={() => onGenerateImageForSlide(activeSlideIdx, stylePreset)}
            disabled={isGeneratingImage}
            className={`py-2.5 px-4 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-sm ${
              appTheme === 'dark'
                ? 'bg-indigo-950/40 hover:bg-indigo-950 border-indigo-900/50 text-indigo-300 hover:text-indigo-200'
                : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700 hover:text-indigo-800'
            }`}
            title="Automatically extract context and render custom images using Pollinations + Gemini"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-600" /> Generate AI Image
          </button>
        </div>

        {/* PPTX Export trigger */}
        <button
          onClick={onExportPPTX}
          className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 dark:shadow-none hover:shadow-indigo-200/50 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> Export PPTX
        </button>
      </div>

      {/* Slide frame viewport container */}
      <div className={`border rounded-[32px] overflow-hidden p-5 transition-colors duration-200 ${
        appTheme === 'dark'
          ? 'border-slate-800 bg-slate-900 shadow-none'
          : 'border-slate-200/80 bg-white shadow-md shadow-indigo-50/20'
      }`}>
        {/* Actual slide display sandbox bounding box */}
        <div
          className="w-full aspect-video rounded-2xl transition-all relative overflow-hidden select-none border border-slate-100 shadow-sm flex flex-col justify-between"
          style={{ backgroundColor: theme.backgroundColor, color: theme.textColor }}
        >
          {/* Top header margin watermark details (if not title) */}
          {activeSlide.type !== 'title' && (
            <div className="px-6 pt-4 flex justify-between items-center text-[9px] font-mono tracking-wider opacity-60">
              <span className="uppercase font-bold" style={{ color: theme.primaryColor }}>SlideForge Presentation</span>
              <span>{activeSlideIdx + 1} / {slides.length}</span>
            </div>
          )}

          {/* Main Slide Core Content Body */}
          <div className="flex-1 h-full">
            {renderSlideBody()}
          </div>
        </div>

        {/* Visual Frame footer slide navigation sliders */}
        <div className="flex items-center justify-between mt-5">
          <div className={`flex items-center gap-1 rounded-xl p-1.5 border transition-colors duration-200 ${
            appTheme === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <button
              onClick={handlePrev}
              disabled={activeSlideIdx === 0}
              className={`p-2 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer ${
                appTheme === 'dark' ? 'hover:bg-slate-850 text-slate-300' : 'hover:bg-white text-slate-600'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-mono px-3 text-slate-500">
              {activeSlideIdx + 1} of {slides.length}
            </span>
            <button
              onClick={handleNext}
              disabled={activeSlideIdx === slides.length - 1}
              className={`p-2 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer ${
                appTheme === 'dark' ? 'hover:bg-slate-850 text-slate-300' : 'hover:bg-white text-slate-600'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNotes(!showNotes)}
              className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                showNotes || activeSlide.speakerNotes
                  ? 'bg-amber-50 border border-amber-200 text-amber-700'
                  : (appTheme === 'dark' ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50')
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {activeSlide.speakerNotes ? "Has Notes" : "Speaker Notes"}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Speaker Notes area */}
      {(showNotes || activeSlide.speakerNotes) && (
        <div className={`border rounded-2xl p-5 space-y-3 animate-fade-in transition-colors duration-200 ${
          appTheme === 'dark'
            ? 'bg-amber-950/20 border-amber-900/40 text-amber-200'
            : 'bg-amber-50/60 border-amber-200'
        }`}>
          <div className={`flex items-center justify-between border-b pb-2 ${
            appTheme === 'dark' ? 'border-amber-900/30' : 'border-amber-200'
          }`}>
            <h5 className={`text-xs font-black uppercase tracking-widest flex items-center gap-2 ${
              appTheme === 'dark' ? 'text-amber-300' : 'text-amber-800'
            }`}>
              <MessageSquare className="h-3.5 w-3.5" /> Slide Speaker Notes
            </h5>
            <span className={`text-[10px] font-mono font-bold ${
              appTheme === 'dark' ? 'text-amber-500' : 'text-amber-600'
            }`}>Exported to slide notes</span>
          </div>
          <p className={`text-xs leading-relaxed italic font-medium ${
            appTheme === 'dark' ? 'text-amber-200/90' : 'text-amber-900'
          }`}>
            {activeSlide.speakerNotes || "No speaker notes written for this slide chunk. Add them on the left using the <!-- notes: text --> format."}
          </p>
        </div>
      )}
    </div>
  );
}
