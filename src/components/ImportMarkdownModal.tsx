import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Sparkles, 
  RefreshCw, 
  Wand2, 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  Trash2, 
  Layout, 
  Check
} from 'lucide-react';
import { Profile, Presentation, SlideTemplate } from '../types';
import { parseMarkdownToSlides, SLIDE_TEMPLATES } from '../utils';

interface ImportMarkdownModalProps {
  user: Profile;
  theme: 'light' | 'dark';
  onImportSuccess: (presentation: Presentation) => void;
  onClose: () => void;
}

export default function ImportMarkdownModal({ user, theme, onImportSuccess, onClose }: ImportMarkdownModalProps) {
  const [title, setTitle] = useState('');
  const [markdownContent, setMarkdownContent] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number } | null>(null);
  
  // Custom workspace options
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('corporate-blue');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [showFormatterNotice, setShowFormatterNotice] = useState<boolean>(false);
  const [formatterMessage, setFormatterMessage] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse slides on the fly
  const parsedSlides = parseMarkdownToSlides(markdownContent);
  const slideCount = parsedSlides.length;

  // Sync active slide index if it goes out of range
  useEffect(() => {
    if (activeSlideIndex >= parsedSlides.length && parsedSlides.length > 0) {
      setActiveSlideIndex(parsedSlides.length - 1);
    }
  }, [parsedSlides.length, activeSlideIndex]);

  // Handle template selection
  const activeTemplate = SLIDE_TEMPLATES.find(t => t.id === selectedTemplateId) || SLIDE_TEMPLATES[0];

  // Process file content
  const processFileText = (text: string, fileName: string) => {
    setMarkdownContent(text);
    
    // Auto generate title from filename (remove extension and format delimiters)
    const cleanedName = fileName.replace(/\.(md|markdown|txt)$/i, '');
    const formattedTitle = cleanedName
      .split(/[-_]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    setTitle(formattedTitle);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      processFileText(content, file.name);
      setUploadedFile({ name: file.name, size: file.size });
    };
    reader.onerror = () => {
      setError('Error reading the selected markdown file.');
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setError('');

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown') && !file.name.endsWith('.txt')) {
      setError('Invalid file type. Please drop a .md, .markdown, or .txt file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      processFileText(content, file.name);
      setUploadedFile({ name: file.name, size: file.size });
    };
    reader.onerror = () => {
      setError('Error reading the dropped file.');
    };
    reader.readAsText(file);
  };

  // Automated Smart Formatting Logic
  const handleAutoFormat = () => {
    if (!markdownContent.trim()) {
      setError('Please load or type some markdown before formatting.');
      return;
    }

    let formatted = markdownContent;
    let transformations = [];

    // 1. Convert star or plus bullets to clean markdown dashes
    const originalBullets = formatted;
    formatted = formatted.replace(/^([ \t]*)[*+]\s+/gm, '$1- ');
    if (formatted !== originalBullets) {
      transformations.push('Standardized lists to use "-" dashes');
    }

    // 2. Fix broken bullet items (e.g. "-Bullet text" -> "- Bullet text")
    const originalBulletSpacing = formatted;
    formatted = formatted.replace(/^([ \t]*)-([^\s-].*)$/gm, '$1- $2');
    if (formatted !== originalBulletSpacing) {
      transformations.push('Repaired spacing for list items');
    }

    // 3. Intelligently insert missing '---' separators for slides
    // If the file does not have any '---' but has multiple H1 or H2 headings (#, ##),
    // let's place separators before each heading except the first.
    if (!formatted.includes('---')) {
      const lines = formatted.split('\n');
      const processedLines: string[] = [];
      let headerCount = 0;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed.startsWith('# ') || trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
          headerCount++;
          if (headerCount > 1) {
            // Append slide partition separator
            processedLines.push('');
            processedLines.push('---');
            processedLines.push('');
          }
        }
        processedLines.push(line);
      }

      if (headerCount > 1) {
        formatted = processedLines.join('\n');
        transformations.push(`Inserted ${headerCount - 1} slide separator ('---') dividers before headings`);
      }
    }

    // 4. Remove excess blank lines (3 or more)
    const originalSpacing = formatted;
    formatted = formatted.replace(/\n{3,}/g, '\n\n');
    if (formatted !== originalSpacing) {
      transformations.push('Collapsed consecutive blank lines');
    }

    setMarkdownContent(formatted);
    setFormatterMessage(
      transformations.length > 0 
        ? `Successfully formatted: ${transformations.join(', ')}.` 
        : 'Markdown already follows optimal presentation standards.'
    );
    setShowFormatterNotice(true);
    setTimeout(() => {
      setShowFormatterNotice(false);
    }, 4500);
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a presentation title.');
      return;
    }
    if (!markdownContent.trim()) {
      setError('Please provide markdown content.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/presentations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id
        },
        body: JSON.stringify({
          title: title.trim(),
          markdownContent: markdownContent,
          templateId: selectedTemplateId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to convert markdown to presentation.');
      }

      onImportSuccess(data.presentation);
    } catch (err: any) {
      setError(err.message || 'Server error converting markdown.');
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Helper to load a starter template to write immediately
  const handleLoadStarter = () => {
    const starter = `# Financial Strategy Overview\n\nWelcome to SlideForge presentation converter.\n\n---\n\n## Market Demographics\n- Growing technology sector\n- Captured 35% key local mindshare\n- Rapid expansion metrics in Q3\n\n---\n\n## Growth Objectives\n- Expand cloud computing infrastructure\n- Lower subscriber acquisition costs\n- Maintain robust isolation & encryption protocols`;
    setMarkdownContent(starter);
    setTitle('Strategy Deck Outline');
  };

  // Access current active slide for rendering
  const activeSlide = parsedSlides[activeSlideIndex];

  return (
    <div className={`rounded-3xl border shadow-2xl overflow-hidden transition-all duration-300 flex flex-col max-h-[90vh] ${
      theme === 'dark'
        ? 'bg-slate-900 border-slate-800 text-slate-100'
        : 'bg-white border-slate-100 text-slate-800'
    }`}>
      {/* Header */}
      <div className={`p-5 flex justify-between items-center border-b ${
        theme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/50'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-100">
            M
          </div>
          <div>
            <h3 className="text-base font-black tracking-tight flex items-center gap-2">
              PowerPoint Markdown Workspace
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                PRO Converter
              </span>
            </h3>
            <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              Seamlessly drag-and-drop .md documents, format list partitions, and view live slide templates in real-time
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className={`p-2 rounded-xl transition-colors ${
            theme === 'dark' ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-100' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'
          }`}
          title="Close Modal"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main split-screen panel */}
      <div className="flex-1 overflow-y-auto p-5">
        {error && (
          <div className="p-4 mb-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3 text-rose-500 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {showFormatterNotice && (
          <div className="p-4 mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start gap-3 text-emerald-500 text-xs animate-fadeIn">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formatterMessage}</span>
          </div>
        )}

        {!markdownContent ? (
          /* INITIAL EMPTY STATE: Upload or Write selector */
          <div className="max-w-xl mx-auto py-12 space-y-6">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/5 scale-[0.99]'
                  : theme === 'dark'
                  ? 'border-slate-800 hover:border-slate-700 hover:bg-slate-950/20 bg-slate-950/10'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-slate-50/5'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                accept=".md,.markdown,.txt"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className={`w-16 h-16 mb-4 ${
                theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
              } rounded-2xl flex items-center justify-center mx-auto shadow-sm`}>
                <Upload className="h-8 w-8" />
              </div>

              <h4 className="font-bold text-lg mb-2">Drag and drop your Markdown file</h4>
              <p className={`text-xs max-w-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'} mb-6`}>
                Upload standard <code className="font-mono bg-slate-800/50 px-1 py-0.5 rounded text-indigo-400">.md</code> or plain text <code className="font-mono bg-slate-800/50 px-1 py-0.5 rounded text-indigo-400">.txt</code> outline files to instantly generate beautifully formatted slides.
              </p>
              
              <button
                type="button"
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-1.5"
              >
                Choose Local File
              </button>
            </div>

            <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
              <span className="h-px bg-slate-850 flex-1"></span>
              <span>OR START WRITING IMMEDIATELY</span>
              <span className="h-px bg-slate-850 flex-1"></span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleLoadStarter}
                type="button"
                className={`p-4 rounded-2xl border text-left transition-all ${
                  theme === 'dark'
                    ? 'border-slate-800 hover:border-indigo-500 hover:bg-slate-950 bg-slate-950/40 text-slate-200'
                    : 'border-slate-100 hover:border-indigo-500 hover:bg-slate-50 bg-slate-50/50 text-slate-700 shadow-sm'
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1.5 text-indigo-500 mb-1.5">
                  <Sparkles className="h-4 w-4" /> Load Strategy Starter
                </div>
                <p className="text-[11px] text-slate-500">
                  Pre-populated presentation outlines with bullet items, slides partitions, and standard guidelines.
                </p>
              </button>

              <button
                onClick={() => setMarkdownContent('# New Presentation\n\n---\n\n## Slide Title\n- Bullet description')}
                type="button"
                className={`p-4 rounded-2xl border text-left transition-all ${
                  theme === 'dark'
                    ? 'border-slate-800 hover:border-indigo-500 hover:bg-slate-950 bg-slate-950/40 text-slate-200'
                    : 'border-slate-100 hover:border-indigo-500 hover:bg-slate-50 bg-slate-50/50 text-slate-700 shadow-sm'
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1.5 text-indigo-500 mb-1.5">
                  <FileText className="h-4 w-4" /> Create Empty Outline
                </div>
                <p className="text-[11px] text-slate-500">
                  Start fresh with custom headings, dividers, and bullet structures.
                </p>
              </button>
            </div>
          </div>
        ) : (
          /* ACTIVE WORKSPACE SPLIT PANEL */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left Panel: Markdown Editor & Metadata */}
            <div className="space-y-4 flex flex-col">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[10px] font-black uppercase tracking-wider mb-1.5 ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Presentation Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="E.g., Q3 Marketing Roadmap"
                    className={`w-full border rounded-xl text-xs font-semibold px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors ${
                      theme === 'dark'
                        ? 'bg-slate-950 border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-850'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-black uppercase tracking-wider mb-1.5 ${
                    theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Design Theme Direction
                  </label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className={`w-full border rounded-xl text-xs font-semibold px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors ${
                      theme === 'dark'
                        ? 'bg-slate-950 border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-850'
                    }`}
                  >
                    {SLIDE_TEMPLATES.map(tmpl => (
                      <option key={tmpl.id} value={tmpl.id}>
                        {tmpl.name} ({tmpl.theme.fontFamily})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Toolbar */}
              <div className={`p-2 rounded-xl flex items-center justify-between border ${
                theme === 'dark' ? 'bg-slate-950/40 border-slate-850' : 'bg-slate-50 border-slate-200 shadow-sm'
              }`}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAutoFormat}
                    className="px-3 py-1.5 bg-indigo-600/10 text-indigo-500 hover:bg-indigo-600/20 border border-indigo-500/20 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                    title="Clean up formatting, bullets and fix headers slide divisions"
                  >
                    <Wand2 className="h-3.5 w-3.5" /> Auto-Format Structure
                  </button>
                  
                  <span className="text-[10px] text-slate-500 font-bold px-2 py-1">
                    {markdownContent.length} chars • {slideCount} slides
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Are you sure you want to discard this and start over?')) {
                      setMarkdownContent('');
                      setTitle('');
                      setUploadedFile(null);
                    }
                  }}
                  className={`p-1.5 rounded-lg border text-rose-500 hover:bg-rose-500/15 transition-colors ${
                    theme === 'dark' ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'
                  }`}
                  title="Discard Outline / Load another"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Text editor box */}
              <div className="flex-1 min-h-[300px] flex flex-col">
                <textarea
                  value={markdownContent}
                  onChange={(e) => setMarkdownContent(e.target.value)}
                  placeholder={`# Presentation Title\n\n---\n\n## Slide Title\n- Bullet items go here\n- Every slide is split using "---"\n\n---\n\n## Second Slide\n- Easy formatting!`}
                  className={`w-full flex-1 border rounded-2xl text-xs font-mono p-4 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors ${
                    theme === 'dark'
                      ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                  }`}
                  style={{ minHeight: '320px' }}
                />
              </div>

              {/* Helpful hint block */}
              <div className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-[11px] ${
                theme === 'dark' ? 'bg-slate-950/20 border-slate-850 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}>
                <Layout className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold mb-0.5">Quick Formatting Syntax Tips</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[10px]">
                    <li>Insert <code className="bg-slate-800 text-indigo-400 px-1 py-0.5 rounded font-mono">---</code> on its own line to create a new PowerPoint slide.</li>
                    <li>Start a line with <code className="bg-slate-800 text-indigo-400 px-1 py-0.5 rounded font-mono">#</code> or <code className="bg-slate-800 text-indigo-400 px-1 py-0.5 rounded font-mono">##</code> to define the slide title.</li>
                    <li>Use <code className="bg-slate-800 text-indigo-400 px-1 py-0.5 rounded font-mono">- Bullet</code> for clean text bullet points.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Right Panel: Interactive PowerPoint Slide Live Preview */}
            <div className={`rounded-2xl border p-5 flex flex-col h-full justify-between select-none ${
              theme === 'dark' ? 'border-slate-800 bg-slate-950/20' : 'border-slate-200 bg-slate-50/50'
            }`}>
              {/* Slide Preview Box Header */}
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-indigo-500" /> Interactive Live Preview
                </span>
                
                {slideCount > 0 && (
                  <span className="text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full">
                    Slide {activeSlideIndex + 1} of {slideCount}
                  </span>
                )}
              </div>

              {/* Simulated Presentation Canvas */}
              <div className="flex-1 flex items-center justify-center min-h-[280px]">
                {slideCount > 0 && activeSlide ? (
                  <div 
                    className="w-full aspect-[16/9] max-w-lg rounded-xl shadow-2xl p-6 flex flex-col justify-between overflow-hidden border border-slate-800 relative transition-all duration-300 transform"
                    style={{ 
                      backgroundColor: activeTemplate.theme.backgroundColor,
                      color: activeTemplate.theme.textColor,
                      fontFamily: activeTemplate.theme.fontFamily
                    }}
                  >
                    {/* Header line decoration */}
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        {activeSlide.type === 'title' ? (
                          <div className="space-y-4 mt-4 text-center w-full">
                            <h1 
                              className="text-2xl md:text-3xl font-black tracking-tight"
                              style={{ color: activeTemplate.theme.primaryColor }}
                            >
                              {activeSlide.title || title || 'Presentation Title'}
                            </h1>
                            {activeSlide.content && (
                              <p className="text-xs opacity-80 max-w-sm mx-auto">
                                {activeSlide.content}
                              </p>
                            )}
                            <div 
                              className="w-12 h-1 mx-auto rounded-full mt-2" 
                              style={{ backgroundColor: activeTemplate.theme.accentColor }} 
                            />
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <h2 
                              className="text-base md:text-lg font-black tracking-tight"
                              style={{ color: activeTemplate.theme.primaryColor }}
                            >
                              {activeSlide.title}
                            </h2>
                            <div 
                              className="w-8 h-0.5 rounded-full" 
                              style={{ backgroundColor: activeTemplate.theme.accentColor }} 
                            />
                          </div>
                        )}
                      </div>

                      <span className="text-[9px] font-bold tracking-widest opacity-35 uppercase font-mono">
                        {activeSlide.type.toUpperCase()}
                      </span>
                    </div>

                    {/* Body content based on type */}
                    {activeSlide.type !== 'title' && (
                      <div className="flex-1 flex flex-col justify-center my-3 text-left">
                        {activeSlide.content && (
                          <p className="text-xs font-medium mb-3 opacity-90 leading-relaxed">
                            {activeSlide.content}
                          </p>
                        )}

                        {activeSlide.bullets && activeSlide.bullets.length > 0 && (
                          <ul className="space-y-1.5">
                            {activeSlide.bullets.map((bullet, bidx) => (
                              <li key={bidx} className="text-xs flex items-start gap-2 leading-snug">
                                <span 
                                  className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" 
                                  style={{ backgroundColor: activeTemplate.theme.accentColor }} 
                                />
                                <span className="opacity-80 font-medium">{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {/* Speaker Notes visual indicator */}
                        {activeSlide.speakerNotes && (
                          <div className="absolute bottom-2.5 left-4 flex items-center gap-1 text-[8px] font-bold tracking-tight opacity-50">
                            <FileText className="h-3 w-3 text-amber-500" /> Note embedded
                          </div>
                        )}
                      </div>
                    )}

                    {/* Footer decoration */}
                    <div className="flex justify-between items-center text-[9px] font-black tracking-widest opacity-40 uppercase pt-2 border-t border-slate-200/10">
                      <span>{title || 'SlideForge Presentation'}</span>
                      <span>Page {activeSlideIndex + 1}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-8 text-slate-500">
                    <Layout className="h-10 w-10 mx-auto opacity-20 mb-2.5" />
                    <p className="text-xs font-bold">Waiting for slide data...</p>
                    <p className="text-[10px] opacity-70">Add '---' on a new line to start previewing slides.</p>
                  </div>
                )}
              </div>

              {/* Navigation controls & lists */}
              <div className="mt-4 space-y-4">
                {slideCount > 0 && (
                  <div className="flex justify-between items-center">
                    <button
                      type="button"
                      disabled={activeSlideIndex === 0}
                      onClick={() => setActiveSlideIndex(p => Math.max(0, p - 1))}
                      className={`p-2 rounded-xl border transition-colors flex items-center gap-1 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed ${
                        theme === 'dark' ? 'border-slate-800 hover:bg-slate-850' : 'border-slate-200 hover:bg-slate-100 bg-white'
                      }`}
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev Slide
                    </button>

                    <div className="flex gap-1 overflow-x-auto max-w-[160px] md:max-w-[240px] px-1 py-1 scrollbar-none">
                      {parsedSlides.map((_, sidx) => (
                        <button
                          key={sidx}
                          type="button"
                          onClick={() => setActiveSlideIndex(sidx)}
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-bold shrink-0 transition-all ${
                            activeSlideIndex === sidx
                              ? 'bg-indigo-600 text-white shadow-md'
                              : theme === 'dark'
                              ? 'bg-slate-900 text-slate-400 hover:bg-slate-850'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {sidx + 1}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={activeSlideIndex === slideCount - 1}
                      onClick={() => setActiveSlideIndex(p => Math.min(slideCount - 1, p + 1))}
                      className={`p-2 rounded-xl border transition-colors flex items-center gap-1 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed ${
                        theme === 'dark' ? 'border-slate-800 hover:bg-slate-850' : 'border-slate-200 hover:bg-slate-100 bg-white'
                      }`}
                    >
                      Next Slide <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Info summary */}
                <div className={`p-3.5 rounded-xl text-center border text-[11px] font-bold ${
                  theme === 'dark' ? 'bg-indigo-600/10 border-indigo-500/10 text-indigo-400' : 'bg-indigo-500/5 border-indigo-500/15 text-indigo-600'
                }`}>
                  ⚡ Slides parse live as you edit. Change headers or select templates above to see modifications instantly!
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {markdownContent && (
        <div className={`p-5 border-t flex justify-end gap-3 ${
          theme === 'dark' ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/50'
        }`}>
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all border ${
              theme === 'dark'
                ? 'border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 shadow-sm'
            }`}
          >
            Cancel
          </button>
          
          <button
            type="button"
            onClick={handleConvert}
            disabled={loading || !markdownContent.trim() || !title.trim() || slideCount === 0}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Converting Outline...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Convert to Presentation
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
