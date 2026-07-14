import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  FileText, 
  Plus, 
  Trash2, 
  Eye, 
  ChevronRight, 
  ChevronLeft,
  Check, 
  Sun, 
  Moon, 
  Upload, 
  Wand2, 
  Download, 
  Settings,
  HelpCircle,
  FileCheck,
  CheckSquare,
  Square,
  RefreshCw,
  FolderOpen,
  Link,
  ChevronLeftCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileSignature,
  FileCode,
  File,
  Sparkle
} from 'lucide-react';
import { SlideParsed, SlideTemplate } from './types';
import { 
  parseMarkdownToSlides, 
  SLIDE_TEMPLATES, 
  generatePPTXBlob, 
  generateDocxBlob, 
  generateTxtBlob, 
  generatePdfHtmlBlob 
} from './utils';
import JSZip from 'jszip';

export default function App() {
  // Dark/Light Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('slideforge_theme') as 'light' | 'dark') || 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('slideforge_theme', theme);
  }, [theme]);

  // Workflow Step: 1 = Input (File/URL), 2 = Preview & Confirm, 3 = Choose Formats & Download
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [inputMethod, setInputMethod] = useState<'upload' | 'url'>('upload');

  // Input states
  const [markdown, setMarkdown] = useState<string>('');
  const [urlInput, setUrlInput] = useState<string>('');
  const [presTitle, setPresTitle] = useState<string>('');

  // Selected Presentation template
  const [selectedTemplate, setSelectedTemplate] = useState<SlideTemplate>(SLIDE_TEMPLATES[0]);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  // Slide-specific custom image captions/alt text state
  const [slideCaptions, setSlideCaptions] = useState<Record<string, string>>({});
  const [showImageCaptions, setShowImageCaptions] = useState<boolean>(false);
  
  // Interaction/UI states
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Selected Export Formats
  const [exportFormats, setExportFormats] = useState({
    pptx: true,
    doc: true,
    pdf: false,
    txt: false
  });
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse slides in real-time
  const parsedSlides = parseMarkdownToSlides(markdown);

  // Sync custom captions
  const slidesWithCaptions = parsedSlides.map(slide => ({
    ...slide,
    imagePrompt: slideCaptions[slide.id] !== undefined ? slideCaptions[slide.id] : slide.imagePrompt,
    imageAlt: slideCaptions[slide.id] !== undefined ? slideCaptions[slide.id] : slide.imagePrompt,
    imageCaption: slideCaptions[slide.id] !== undefined ? slideCaptions[slide.id] : slide.imagePrompt,
  }));

  // Sync slide preview index if bounds change
  useEffect(() => {
    if (activeSlideIdx >= slidesWithCaptions.length && slidesWithCaptions.length > 0) {
      setActiveSlideIdx(slidesWithCaptions.length - 1);
    }
  }, [slidesWithCaptions.length, activeSlideIdx]);

  // Default demo markdown text
  const loadDemoMarkdown = () => {
    setPresTitle('Smart Presentation Outline');
    setMarkdown(`# Global Expansion Strategy\nStrategic directions and market capture targets for 2026.\n\n---\n\n## Core Execution Metrics\n- Scalable micro-frontends with high-isolation structures\n- Target 10M active monthly subscribers\n- Maintain robust compliance policies\n\n---\n\n## Market Demographics\n| Phase | Goal | Target |\n| :--- | :--- | :--- |\n| Q1 | Core Deployment | 100% |\n| Q2 | User Migration | 85% |\n| Q3 | Global Scaling | Complete |\n\n---\n\n## Growth Outlook\n"This tool completely removed slide creation anxiety. Literally took me 30 seconds."\n<!-- notes: Emphasize the rapid 30-second conversion speed during the pitch -->`);
    setActiveSlideIdx(0);
    setSuccessMessage('Demo markdown loaded! Click "Submit & View Preview" to see the slides.');
    setTimeout(() => setSuccessMessage(''), 4500);
  };

  // Populate preset URL for easy user testing
  const loadDemoUrl = () => {
    setUrlInput('https://raw.githubusercontent.com/commonmark/commonmark-spec/master/spec.txt');
    setSuccessMessage('Demo Markdown URL populated! Click "Submit & View Preview" to fetch.');
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  // Handle Drag/Drop operations
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFileContent = (text: string, filename: string) => {
    setError('');
    setMarkdown(text);

    // Auto-detect title from file name
    const baseName = filename.replace(/\.(md|markdown|txt)$/i, '');
    const cleanedTitle = baseName
      .split(/[-_]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    setPresTitle(cleanedTitle || 'Imported Presentation');
    setActiveSlideIdx(0);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown') && !file.name.endsWith('.txt')) {
      setError('Unsupported file type. Please upload a .md, .markdown, or .txt file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      processFileContent(content, file.name);
      setSuccessMessage(`Loaded ${file.name} successfully! Click Submit below.`);
      setTimeout(() => setSuccessMessage(''), 4000);
    };
    reader.onerror = () => {
      setError('An error occurred while reading your file.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      processFileContent(content, file.name);
      setSuccessMessage(`Loaded ${file.name} successfully! Click Submit below.`);
      setTimeout(() => setSuccessMessage(''), 4000);
    };
    reader.onerror = () => {
      setError('An error occurred while reading your file.');
    };
    reader.readAsText(file);
  };

  // Workflow Submit Handler (Step 1 -> Step 2)
  const handleStep1Submit = async () => {
    setError('');
    
    if (inputMethod === 'url') {
      if (!urlInput.trim()) {
        setError('Please enter a valid markdown file URL.');
        return;
      }
      setIsLoading(true);
      try {
        const fetchUrl = `/api/fetch-markdown?url=${encodeURIComponent(urlInput.trim())}`;
        const res = await fetch(fetchUrl);
        if (!res.ok) {
          throw new Error(`Failed to load markdown. HTTP status ${res.status}`);
        }
        const data = await res.json();
        if (!data.content || !data.content.trim()) {
          throw new Error('The URL returned an empty file.');
        }
        setMarkdown(data.content);

        // Auto-detect presentation title from URL filename
        const filename = urlInput.substring(urlInput.lastIndexOf('/') + 1) || 'URL Presentation';
        const baseName = filename.replace(/\.(md|markdown|txt|\?.*)$/i, '');
        const cleanedTitle = baseName
          .split(/[-_]+/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');

        setPresTitle(cleanedTitle || 'URL Presentation');
        setActiveSlideIdx(0);
        setStep(2);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch markdown file. Please verify that the URL is public and contains raw text/markdown.');
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!markdown.trim()) {
        setError('Please choose a local markdown file, write an outline, or click "Load Demo Markdown" to populate.');
        return;
      }
      setStep(2);
    }
  };

  // Automated Outline Beautifier
  const handleAutoFormat = () => {
    if (!markdown.trim()) {
      setError('No outline content available to format.');
      return;
    }

    let formatted = markdown;
    let improvements: string[] = [];

    // Standardize bullet points from * or + to -
    const initialBullets = formatted;
    formatted = formatted.replace(/^([ \t]*)[*+]\s+/gm, '$1- ');
    if (formatted !== initialBullets) {
      improvements.push('unified lists with standard "-" dashes');
    }

    // Fix bullet points missing trailing space (e.g. "-Text" to "- Text")
    const initialSpacing = formatted;
    formatted = formatted.replace(/^([ \t]*)-([^\s-].*)$/gm, '$1- $2');
    if (formatted !== initialSpacing) {
      improvements.push('fixed list spacings');
    }

    // Intelligently insert '---' slide divider tags before # or ## headings if not present
    if (!formatted.includes('---')) {
      const lines = formatted.split('\n');
      const formattedLines: string[] = [];
      let headCount = 0;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed.startsWith('# ') || trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
          headCount++;
          if (headCount > 1) {
            formattedLines.push('');
            formattedLines.push('---');
            formattedLines.push('');
          }
        }
        formattedLines.push(line);
      }

      if (headCount > 1) {
        formatted = formattedLines.join('\n');
        improvements.push(`injected ${headCount - 1} missing '---' slide dividers`);
      }
    }

    // Collapse consecutive blank lines (3 or more)
    const initialConsects = formatted;
    formatted = formatted.replace(/\n{3,}/g, '\n\n');
    if (formatted !== initialConsects) {
      improvements.push('trimmed trailing blank spaces');
    }

    setMarkdown(formatted);
    setSuccessMessage(
      improvements.length > 0 
        ? `Formatted successfully: ${improvements.join(', ')}.` 
        : 'Markdown already meets optimal formatting benchmarks!'
    );
    setTimeout(() => setSuccessMessage(''), 4500);
  };

  // Toggle export format selection
  const handleToggleFormat = (format: 'pptx' | 'doc' | 'pdf' | 'txt') => {
    setExportFormats(prev => ({
      ...prev,
      [format]: !prev[format]
    }));
  };

  // Trigger browser download of compiled blob
  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Core Multi-format export engine
  const handleExportSelection = async () => {
    const activeFormats = Object.entries(exportFormats)
      .filter(([_, isSelected]) => isSelected)
      .map(([format]) => format);

    if (activeFormats.length === 0) {
      setError('Please choose at least one document format to download.');
      return;
    }

    setIsExporting(true);
    setError('');

    try {
      const cleanedTitle = (presTitle || 'presentation').replace(/[^a-z0-9]/gi, '_').toLowerCase();

      // Single file download (unzipped, straight convert)
      if (activeFormats.length === 1) {
        const format = activeFormats[0];
        if (format === 'pptx') {
          const blob = await generatePPTXBlob(presTitle || 'Untitled Presentation', slidesWithCaptions, selectedTemplate);
          triggerDownload(blob, `slideforge_${cleanedTitle}.pptx`);
        } else if (format === 'doc') {
          // Word document content is HTML wrapper. Named .doc, word opens it flawlessly without compression corrupt message.
          const blob = generateDocxBlob(presTitle || 'Untitled Presentation', slidesWithCaptions);
          triggerDownload(blob, `slideforge_${cleanedTitle}.doc`);
        } else if (format === 'txt') {
          const blob = generateTxtBlob(presTitle || 'Untitled Presentation', slidesWithCaptions);
          triggerDownload(blob, `slideforge_${cleanedTitle}.txt`);
        } else if (format === 'pdf') {
          const blob = generatePdfHtmlBlob(presTitle || 'Untitled Presentation', slidesWithCaptions, selectedTemplate);
          triggerDownload(blob, `slideforge_${cleanedTitle}_printable.html`);
        }
        setSuccessMessage(`Document exported successfully in ${format.toUpperCase()} format!`);
      } else {
        // Multi-file ZIP download
        const zip = new JSZip();

        if (exportFormats.pptx) {
          const blob = await generatePPTXBlob(presTitle || 'Untitled Presentation', slidesWithCaptions, selectedTemplate);
          zip.file(`slideforge_${cleanedTitle}.pptx`, blob);
        }
        if (exportFormats.doc) {
          const blob = generateDocxBlob(presTitle || 'Untitled Presentation', slidesWithCaptions);
          zip.file(`slideforge_${cleanedTitle}.doc`, blob);
        }
        if (exportFormats.txt) {
          const blob = generateTxtBlob(presTitle || 'Untitled Presentation', slidesWithCaptions);
          zip.file(`slideforge_${cleanedTitle}.txt`, blob);
        }
        if (exportFormats.pdf) {
          const blob = generatePdfHtmlBlob(presTitle || 'Untitled Presentation', slidesWithCaptions, selectedTemplate);
          zip.file(`slideforge_${cleanedTitle}_printable.html`, blob);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(zipBlob, `slideforge_${cleanedTitle}_bundle.zip`);
        setSuccessMessage(`Bundle compiled! Saved ${activeFormats.length} files successfully into a unified ZIP file.`);
      }

      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err: any) {
      console.error(err);
      setError('Failed to export files. Please verify the markdown format.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetWorkspace = () => {
    setMarkdown('');
    setUrlInput('');
    setPresTitle('');
    setError('');
    setSuccessMessage('');
    setStep(1);
  };

  const activeSlide = slidesWithCaptions[activeSlideIdx] || slidesWithCaptions[0];

  return (
    <div className={`min-h-screen flex flex-col justify-between antialiased font-sans transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Visual Navigation Bar */}
      <header className={`h-20 backdrop-blur-md border-b px-6 md:px-12 flex items-center justify-between sticky top-0 z-50 transition-colors duration-300 ${
        theme === 'dark' ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-650 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-indigo-500/20">
            SF
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight flex items-center gap-2">
              SlideForge <span className="text-[10px] bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Minimal Suite</span>
            </h1>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
              Lean Markdown Conversion Workflow
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              onClick={handleResetWorkspace}
              className={`py-2 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                theme === 'dark' 
                  ? 'border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white' 
                  : 'border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-800 bg-white'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" /> Start Over
            </button>
          )}

          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              theme === 'dark' 
                ? 'border-slate-800 hover:bg-slate-800 text-amber-400 bg-slate-900' 
                : 'border-slate-200 hover:bg-slate-100 text-slate-600 bg-white'
            }`}
            title="Toggle theme view"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Workflow container */}
      <main className="flex-1 max-w-[1300px] w-full mx-auto p-4 md:p-8 flex flex-col justify-start">
        
        {/* Progress Stepper Indicator */}
        <div className="max-w-3xl mx-auto w-full mb-8">
          <div className="grid grid-cols-3 gap-2">
            <div className={`p-3 rounded-2xl border transition-all text-center ${
              step === 1 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-black' 
                : 'border-slate-200 dark:border-slate-800 opacity-60 text-slate-500'
            }`}>
              <div className="text-[10px] uppercase tracking-wider font-bold">Step 1</div>
              <div className="text-xs truncate">Load Markdown</div>
            </div>

            <div className={`p-3 rounded-2xl border transition-all text-center ${
              step === 2 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-black' 
                : 'border-slate-200 dark:border-slate-800 opacity-60 text-slate-500'
            }`}>
              <div className="text-[10px] uppercase tracking-wider font-bold">Step 2</div>
              <div className="text-xs truncate">Preview & Confirm</div>
            </div>

            <div className={`p-3 rounded-2xl border transition-all text-center ${
              step === 3 
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-black' 
                : 'border-slate-200 dark:border-slate-800 opacity-60 text-slate-500'
            }`}>
              <div className="text-[10px] uppercase tracking-wider font-bold">Step 3</div>
              <div className="text-xs truncate">Formats & Download</div>
            </div>
          </div>
        </div>

        {/* Global Feedback Banners */}
        {error && (
          <div className="max-w-3xl mx-auto w-full p-4 mb-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3 text-rose-500 text-xs animate-fade-in">
            <span className="text-sm mt-0.5">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="max-w-3xl mx-auto w-full p-4 mb-6 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3 text-emerald-500 text-xs animate-fade-in">
            <span className="text-sm mt-0.5">✅</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* ==================== STEP 1: CONTENT INPUT ==================== */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto w-full space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl md:text-3xl font-black tracking-tight">Markdown Conversion Wizard</h2>
              <p className={`text-xs md:text-sm max-w-md mx-auto ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Import your markdown outline by selecting a local file or providing a publicly hosted file URL to build professional slides.
              </p>
            </div>

            {/* Input Selection Tabs */}
            <div className={`p-1.5 rounded-2xl border flex gap-1 ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                onClick={() => setInputMethod('upload')}
                className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  inputMethod === 'upload'
                    ? theme === 'dark' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-250'
                }`}
              >
                <Upload className="h-4 w-4" /> Local File Upload
              </button>

              <button
                onClick={() => setInputMethod('url')}
                className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  inputMethod === 'url'
                    ? theme === 'dark' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-250'
                }`}
              >
                <Link className="h-4 w-4" /> Public Markdown URL
              </button>
            </div>

            {/* TAB CONTENT 1: LOCAL FILE UPLOAD / DIRECT TYPE */}
            {inputMethod === 'upload' && (
              <div className="space-y-4">
                {/* Drag / Drop box */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-500/5'
                      : theme === 'dark'
                      ? 'border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50 shadow-sm'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".md,.markdown,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className={`w-12 h-12 mb-3 rounded-xl flex items-center justify-center mx-auto shadow-sm ${
                    theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <Upload className="h-6 w-6" />
                  </div>

                  <h3 className="font-bold text-sm mb-1">Drag & Drop your Markdown File here</h3>
                  <p className={`text-[11px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'} mb-4`}>
                    Supports <code className="font-mono bg-indigo-500/10 px-1 py-0.5 rounded text-indigo-500">.md</code>, <code className="font-mono bg-indigo-500/10 px-1 py-0.5 rounded text-indigo-500">.markdown</code>, or <code className="font-mono bg-indigo-500/10 px-1 py-0.5 rounded text-indigo-500">.txt</code> files
                  </p>

                  <button
                    type="button"
                    className="py-2.5 px-4 bg-indigo-650 hover:bg-indigo-600 text-white font-bold text-xs rounded-lg transition-all"
                  >
                    Select File
                  </button>
                </div>

                {/* Optional Manual Editor panel */}
                <div className={`border rounded-[24px] p-4 space-y-3 ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Or edit raw markdown below:
                    </label>
                    <button
                      type="button"
                      onClick={loadDemoMarkdown}
                      className="text-[10px] text-indigo-500 font-bold hover:underline cursor-pointer"
                    >
                      💡 Load Demo Markdown Outline
                    </button>
                  </div>
                  <textarea
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    placeholder={`# Slide One Title\n- Bullet point A\n- Bullet point B\n\n---\n\n## Slide Two Title\n- Bullet point C\n- Bullet point D`}
                    className={`w-full h-44 border rounded-xl text-xs font-mono p-4 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                      theme === 'dark'
                        ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                  />
                  {markdown && (
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                      <span>{markdown.length} characters</span>
                      <span>{markdown.split(/\n\s*---\s*\n/).filter(Boolean).length} slides detected</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: PUBLIC MARKDOWN URL */}
            {inputMethod === 'url' && (
              <div className={`border rounded-[24px] p-6 space-y-5 ${
                theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Public Markdown File URL
                    </label>
                    <button
                      type="button"
                      onClick={loadDemoUrl}
                      className="text-[10px] text-indigo-500 font-bold hover:underline cursor-pointer"
                    >
                      💡 Use Demo URL
                    </button>
                  </div>
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/user/repo/main/presentation.md"
                    className={`w-full border rounded-xl text-xs px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                      theme === 'dark'
                        ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                  />
                </div>

                <div className={`p-4 rounded-xl text-[11px] leading-relaxed flex items-start gap-2.5 ${
                  theme === 'dark' ? 'bg-slate-950/40 text-slate-400' : 'bg-slate-50 text-slate-500'
                }`}>
                  <HelpCircle className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    Make sure the URL is direct raw content (e.g., from <strong className="text-indigo-500">raw.githubusercontent.com</strong> or similar). Our server automatically proxies requests to avoid CORS block issues!
                  </div>
                </div>
              </div>
            )}

            {/* Submit Action Block */}
            <button
              onClick={handleStep1Submit}
              disabled={isLoading || (inputMethod === 'upload' ? !markdown.trim() : !urlInput.trim())}
              className="w-full py-4 bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Fetching and parsing markdown...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" /> Submit & View Preview <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}

        {/* ==================== STEP 2: PREVIEW & CONFIRM ==================== */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
                  <Eye className="text-indigo-500 h-5 w-5" /> Slide outline Preview & Theme select
                </h2>
                <p className="text-xs text-slate-400">
                  Review the slide structures parsed from your markdown. Select a theme template and confirm to download.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Theme select dropdown */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 font-bold">Theme:</span>
                  <select
                    value={selectedTemplate.id}
                    onChange={(e) => {
                      const matched = SLIDE_TEMPLATES.find(t => t.id === e.target.value);
                      if (matched) setSelectedTemplate(matched);
                    }}
                    className={`border rounded-xl text-xs font-bold px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                      theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                    }`}
                  >
                    {SLIDE_TEMPLATES.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleAutoFormat}
                  className="py-2 px-3 border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-indigo-500 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                  title="Correct indentation, bullets, and spacing automatically"
                >
                  <Wand2 className="h-3 w-3" /> Auto-Format
                </button>
              </div>
            </div>

            {/* Split Preview Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Outline Editor / Summary (5 columns) */}
              <div className="lg:col-span-5 space-y-4">
                <div className={`border rounded-[24px] p-5 space-y-4 ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      Presentation Document Title
                    </label>
                    <input
                      type="text"
                      value={presTitle}
                      onChange={(e) => setPresTitle(e.target.value)}
                      placeholder="Enter custom presentation title"
                      className={`w-full border rounded-xl text-xs font-bold px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-100'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      Edit Markdown Source Code
                    </label>
                    <textarea
                      value={markdown}
                      onChange={(e) => setMarkdown(e.target.value)}
                      className={`w-full h-80 border rounded-xl text-xs font-mono p-4 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                        theme === 'dark'
                          ? 'bg-slate-950 border-slate-800 text-slate-100'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    />
                  </div>

                  <div className="text-[11px] text-slate-400 font-bold flex justify-between">
                    <span>Parsed Slides: {parsedSlides.length}</span>
                    <span>Format with standard markdown</span>
                  </div>
                </div>
              </div>

              {/* Right Slide Preview Canvas (7 columns) */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* Visualizer card */}
                <div className={`border rounded-[24px] p-6 space-y-4 ${
                  theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="flex justify-between items-center border-b pb-2 border-slate-200/10">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Interactive Slide Preview
                    </span>
                    {parsedSlides.length > 0 && (
                      <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-0.5 rounded-full">
                        Slide {activeSlideIdx + 1} of {parsedSlides.length}
                      </span>
                    )}
                  </div>

                  {parsedSlides.length > 0 && activeSlide ? (
                    <div
                      className="w-full aspect-[16/9] rounded-2xl p-6 md:p-8 flex flex-col justify-between overflow-hidden relative shadow-lg transition-all duration-300 border border-slate-250/10"
                      style={{
                        backgroundColor: selectedTemplate.theme.backgroundColor,
                        color: selectedTemplate.theme.textColor,
                        fontFamily: selectedTemplate.theme.fontFamily
                      }}
                    >
                      {/* Top Header Watermark */}
                      <div className="flex justify-between items-start">
                        <span 
                          className="text-[10px] font-black tracking-widest uppercase opacity-50"
                          style={{ color: selectedTemplate.theme.primaryColor }}
                        >
                          {presTitle || 'Smart Outline Presentation'}
                        </span>
                        <span className="text-[9px] font-black tracking-widest opacity-35 font-mono">
                          {activeSlide.type.toUpperCase()}
                        </span>
                      </div>

                      {/* Main slide content area */}
                      <div className="flex-1 flex flex-col justify-center my-3 text-left">
                        {activeSlide.type === 'title' ? (
                          <div className="text-center space-y-2">
                            <h2 
                              className="text-2xl md:text-3xl font-extrabold tracking-tight leading-snug"
                              style={{ color: selectedTemplate.theme.primaryColor }}
                            >
                              {activeSlide.title || presTitle || 'Untitled Presentation'}
                            </h2>
                            {activeSlide.content && (
                              <p className="text-xs opacity-80 max-w-md mx-auto leading-relaxed">
                                {activeSlide.content}
                              </p>
                            )}
                            <div 
                              className="w-12 h-1 mx-auto rounded-full mt-2"
                              style={{ backgroundColor: selectedTemplate.theme.accentColor }}
                            />
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <h3 
                                className="text-lg md:text-xl font-bold tracking-tight"
                                style={{ color: selectedTemplate.theme.primaryColor }}
                              >
                                {activeSlide.title}
                              </h3>
                              <div 
                                className="w-8 h-0.5 rounded-full"
                                style={{ backgroundColor: selectedTemplate.theme.accentColor }}
                              />
                            </div>

                            {/* Check if layout is image-left or image-right */}
                            {activeSlide.type === 'image-left' || activeSlide.type === 'image-right' ? (
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                                {activeSlide.type === 'image-left' && (
                                  <div className="md:col-span-5 h-[120px] rounded-lg overflow-hidden bg-slate-800/20 dark:bg-slate-800/40 border border-slate-200/10 relative shrink-0">
                                    <img 
                                      src={activeSlide.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=60"} 
                                      alt={activeSlide.imagePrompt || "AI Generated Imagery"} 
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                    {activeSlide.imagePrompt && (
                                      <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white p-1 text-[8px] font-medium truncate text-center backdrop-blur-xs">
                                        Alt: {activeSlide.imagePrompt}
                                      </div>
                                    )}
                                  </div>
                                )}
                                
                                <div className={`${activeSlide.type === 'image-left' || activeSlide.type === 'image-right' ? 'md:col-span-7' : 'md:col-span-12'} space-y-1.5`}>
                                  {activeSlide.content && (
                                    <p className="text-[11px] md:text-xs opacity-95 leading-relaxed font-medium">
                                      {activeSlide.content}
                                    </p>
                                  )}

                                  {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                                    <ul className="space-y-1">
                                      {activeSlide.bullets.map((bullet, idx) => (
                                        <li key={idx} className="text-[11px] md:text-xs flex items-start gap-1.5 leading-relaxed">
                                          <span 
                                            className="w-1 h-1 rounded-full mt-1.5 shrink-0"
                                            style={{ backgroundColor: selectedTemplate.theme.accentColor }}
                                          />
                                          <span className="opacity-85 font-medium">{bullet}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                {activeSlide.type === 'image-right' && (
                                  <div className="md:col-span-5 h-[120px] rounded-lg overflow-hidden bg-slate-800/20 dark:bg-slate-800/40 border border-slate-200/10 relative shrink-0">
                                    <img 
                                      src={activeSlide.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=60"} 
                                      alt={activeSlide.imagePrompt || "AI Generated Imagery"} 
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                    {activeSlide.imagePrompt && (
                                      <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white p-1 text-[8px] font-medium truncate text-center backdrop-blur-xs">
                                        Alt: {activeSlide.imagePrompt}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <>
                                {activeSlide.content && (
                                  <p className="text-[11px] md:text-xs opacity-95 leading-relaxed font-medium">
                                    {activeSlide.content}
                                  </p>
                                )}

                                {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                                  <ul className="space-y-1.5">
                                    {activeSlide.bullets.map((bullet, idx) => (
                                      <li key={idx} className="text-[11px] md:text-xs flex items-start gap-2 leading-relaxed">
                                        <span 
                                          className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                                          style={{ backgroundColor: selectedTemplate.theme.accentColor }}
                                        />
                                        <span className="opacity-85 font-medium">{bullet}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}

                                {activeSlide.type === 'table' && activeSlide.table && (
                                  <div className="overflow-x-auto max-h-[140px] border border-slate-200/10 rounded-lg">
                                    <table className="w-full text-[10px] text-left border-collapse">
                                      <thead>
                                        <tr style={{ backgroundColor: selectedTemplate.theme.primaryColor, color: '#FFFFFF' }}>
                                          {activeSlide.table.headers.map((h, i) => (
                                            <th key={i} className="p-2 font-bold">{h}</th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {activeSlide.table.rows.map((row, i) => (
                                          <tr key={i} className="border-b border-slate-250/10">
                                            {row.map((cell, j) => (
                                              <td key={j} className="p-2 opacity-90">{cell}</td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex justify-between items-center text-[9px] font-black tracking-widest opacity-40 uppercase pt-2 border-t border-slate-200/10">
                        <span>SlideForge Engine</span>
                        <span>Slide {activeSlideIdx + 1}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-12 text-slate-500">
                      <FileText className="h-10 w-10 mx-auto opacity-20 mb-2" />
                      <p className="text-xs font-bold">No slides parsed</p>
                    </div>
                  )}

                  {/* Navigation Controls */}
                  {parsedSlides.length > 0 && (
                    <div className="flex justify-between items-center pt-2">
                      <button
                        onClick={() => setActiveSlideIdx(p => Math.max(0, p - 1))}
                        disabled={activeSlideIdx === 0}
                        className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed ${
                          theme === 'dark' ? 'border-slate-800 hover:bg-slate-850' : 'border-slate-200 hover:bg-slate-100 bg-white'
                        }`}
                      >
                        <ChevronLeft className="h-4 w-4" /> Prev Slide
                      </button>

                      <div className="flex gap-1 overflow-x-auto max-w-[200px] px-1 py-1 scrollbar-none">
                        {parsedSlides.map((_, sIdx) => (
                          <button
                            key={sIdx}
                            onClick={() => setActiveSlideIdx(sIdx)}
                            className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 transition-all ${
                              activeSlideIdx === sIdx
                                ? 'bg-indigo-650 text-white shadow-md'
                                : theme === 'dark'
                                ? 'bg-slate-900 text-slate-400 hover:bg-slate-850'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {sIdx + 1}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setActiveSlideIdx(p => Math.min(parsedSlides.length - 1, p + 1))}
                        disabled={activeSlideIdx === parsedSlides.length - 1}
                        className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed ${
                          theme === 'dark' ? 'border-slate-800 hover:bg-slate-850' : 'border-slate-200 hover:bg-slate-100 bg-white'
                        }`}
                      >
                        Next Slide <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Image Captions Toggle & Editor */}
                <div className={`p-4 rounded-[20px] border text-xs space-y-3 transition-all ${
                  theme === 'dark' 
                    ? 'bg-slate-900 border-slate-800' 
                    : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" />
                      <div>
                        <h4 className="font-extrabold text-xs tracking-tight">Slide-Specific Image Caption</h4>
                        <p className={`text-[10px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                          Define screen-reader alt text and slide captions for AI-generated imagery
                        </p>
                      </div>
                    </div>
                    
                    {/* Toggle Button */}
                    <button
                      onClick={() => setShowImageCaptions(!showImageCaptions)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                        showImageCaptions
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : theme === 'dark'
                          ? 'border-slate-800 text-slate-400 hover:bg-slate-850'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-100 bg-white'
                      }`}
                    >
                      {showImageCaptions ? 'Hide Caption Editor' : 'Show Caption Editor'}
                    </button>
                  </div>

                  {showImageCaptions && (
                    <div className="pt-3 border-t border-slate-200/10 space-y-3">
                      {(activeSlide.type === 'image-left' || activeSlide.type === 'image-right' || activeSlide.imageUrl || activeSlide.imagePrompt) ? (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                            <span>Image Layout Detected: <strong className="text-indigo-400 font-bold">{activeSlide.type.toUpperCase()}</strong></span>
                            <span className="text-emerald-500 font-bold">● Active Imagery</span>
                          </div>
                          
                          <div className="space-y-1">
                            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Define Image Alt Text / Caption:
                            </label>
                            <textarea
                              value={slideCaptions[activeSlide.id] !== undefined ? slideCaptions[activeSlide.id] : (activeSlide.imagePrompt || '')}
                              onChange={(e) => {
                                setSlideCaptions(prev => ({
                                  ...prev,
                                  [activeSlide.id]: e.target.value
                                }));
                              }}
                              placeholder="e.g. A corporate modern vector diagram of microservice scaling arrows with glowing nodes..."
                              className={`w-full h-16 border rounded-xl text-xs p-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                                theme === 'dark'
                                  ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-700'
                                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                              }`}
                            />
                            <p className="text-[10px] text-slate-400 italic">
                              This text is saved as official metadata for screen readers and beautiful slide-specific alt tags across PPTX and PDF exports.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-center p-3 rounded-xl bg-slate-500/5">
                          <p className={`text-[11px] ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                            This slide does not have an active image layout. To create a slide with imagery, include a markdown image tag like <code>![alt text](image-url)</code> or an <code>&lt;!-- image: Description --&gt;</code> comment in your markdown source!
                          </p>
                          <div className="pt-2 text-left space-y-1">
                            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Define Pre-emptive Alt Text/Caption:
                            </label>
                            <textarea
                              value={slideCaptions[activeSlide.id] !== undefined ? slideCaptions[activeSlide.id] : (activeSlide.imagePrompt || '')}
                              onChange={(e) => {
                                setSlideCaptions(prev => ({
                                  ...prev,
                                  [activeSlide.id]: e.target.value
                                }));
                              }}
                              placeholder="Define alt text ahead of time..."
                              className={`w-full h-12 border rounded-xl text-xs p-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
                                theme === 'dark'
                                  ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-750'
                                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                              }`}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Speaker notes section */}
                {parsedSlides.length > 0 && activeSlide?.speakerNotes && (
                  <div className={`p-4 rounded-xl border text-xs space-y-1 ${
                    theme === 'dark' 
                      ? 'bg-amber-950/25 border-amber-900/40 text-amber-250' 
                      : 'bg-amber-50/70 border-amber-200 text-amber-900'
                  }`}>
                    <h4 className="font-extrabold uppercase tracking-wider text-[9px] text-amber-500 flex items-center gap-1">
                      📢 Embedded Speaker Notes cue
                    </h4>
                    <p className="italic">"{activeSlide.speakerNotes}"</p>
                  </div>
                )}
              </div>

            </div>

            {/* Step Navigation Action Bottom */}
            <div className="flex justify-between items-center pt-4">
              <button
                onClick={() => setStep(1)}
                className={`py-3 px-6 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  theme === 'dark' 
                    ? 'border-slate-800 hover:bg-slate-800 text-slate-300' 
                    : 'border-slate-200 hover:bg-slate-100 text-slate-600 bg-white'
                }`}
              >
                <ChevronLeft className="h-4 w-4" /> Back to Upload
              </button>

              <button
                onClick={() => setStep(3)}
                className="py-3 px-8 bg-indigo-650 hover:bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                Confirm Presentation & Continue <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ==================== STEP 3: FORMAT SELECTION & DOWNLOAD ==================== */}
        {step === 3 && (
          <div className="max-w-2xl mx-auto w-full space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black tracking-tight">Select Export Formats & Download</h2>
              <p className={`text-xs md:text-sm max-w-md mx-auto ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Choose the desired formats for your document conversion. If you select multiple options, we will automatically compile them into a single high-compression ZIP package!
              </p>
            </div>

            {/* Checkbox formats list */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* PPTX choice card */}
              <div
                onClick={() => handleToggleFormat('pptx')}
                className={`p-4 rounded-2xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                  exportFormats.pptx
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-500'
                    : theme === 'dark'
                    ? 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 shadow-sm'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {exportFormats.pptx ? (
                    <CheckSquare className="h-5 w-5 text-indigo-500" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="text-left space-y-0.5">
                  <div className="text-sm font-black flex items-center gap-1.5">
                    <Sparkle className="h-4 w-4 text-amber-500" /> MS PowerPoint (.pptx)
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    High-fidelity visual presentation slide deck compatible with MS PowerPoint, Google Slides, and Keynote.
                  </p>
                </div>
              </div>

              {/* DOC outline report card (using .doc format directly) */}
              <div
                onClick={() => handleToggleFormat('doc')}
                className={`p-4 rounded-2xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                  exportFormats.doc
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-500'
                    : theme === 'dark'
                    ? 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 shadow-sm'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {exportFormats.doc ? (
                    <CheckSquare className="h-5 w-5 text-indigo-500" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="text-left space-y-0.5">
                  <div className="text-sm font-black flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-blue-500" /> MS Word Outline (.doc)
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    Beautiful structured report containing all slide text, tables, and codes. Completely clean and verified for MS Word.
                  </p>
                </div>
              </div>

              {/* Printable Presentation card */}
              <div
                onClick={() => handleToggleFormat('pdf')}
                className={`p-4 rounded-2xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                  exportFormats.pdf
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-500'
                    : theme === 'dark'
                    ? 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 shadow-sm'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {exportFormats.pdf ? (
                    <CheckSquare className="h-5 w-5 text-indigo-500" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="text-left space-y-0.5">
                  <div className="text-sm font-black flex items-center gap-1.5">
                    <FileCode className="h-4 w-4 text-emerald-500" /> Printable Slide-PDF (.html)
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    Interactive single-file landscape web presentation. Print/Save to vector PDF using standard Ctrl+P.
                  </p>
                </div>
              </div>

              {/* TXT plaintext summary card */}
              <div
                onClick={() => handleToggleFormat('txt')}
                className={`p-4 rounded-2xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                  exportFormats.txt
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-500'
                    : theme === 'dark'
                    ? 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 shadow-sm'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {exportFormats.txt ? (
                    <CheckSquare className="h-5 w-5 text-indigo-500" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="text-left space-y-0.5">
                  <div className="text-sm font-black flex items-center gap-1.5">
                    <File className="h-4 w-4 text-amber-500" /> Plain Text Summary (.txt)
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    Standard pure plaintext format document. Perfect for copy-pasting outlines or reading quickly.
                  </p>
                </div>
              </div>

            </div>

            {/* Master Action Trigger button */}
            <div className="space-y-4 pt-4">
              <button
                onClick={handleExportSelection}
                disabled={isExporting || Object.values(exportFormats).filter(Boolean).length === 0}
                className="w-full py-4 bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-black text-xs rounded-xl shadow-xl hover:shadow-2xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isExporting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" /> Compiling Document Packages...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" /> 
                    {Object.values(exportFormats).filter(Boolean).length > 1 
                      ? `Compile & Download Multi-Format ZIP Bundle (.zip)` 
                      : `Compile & Download Selected Document`}
                  </>
                )}
              </button>

              {/* Back controls */}
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setStep(2)}
                  className={`py-2 px-4 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                    theme === 'dark' ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100 bg-white'
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" /> Back to Preview
                </button>

                <button
                  onClick={handleResetWorkspace}
                  className="text-xs text-indigo-500 hover:underline font-bold cursor-pointer"
                >
                  Clear and Start Over
                </button>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Aesthetic Minimal Footer */}
      <footer className={`h-16 border-t flex items-center justify-center text-[10px] font-black uppercase tracking-widest px-6 transition-colors duration-200 ${
        theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-white border-slate-200 text-slate-400'
      }`}>
        <span>SlideForge Convert Suite • 100% Secure Client-Side Engine</span>
      </footer>
    </div>
  );
}
