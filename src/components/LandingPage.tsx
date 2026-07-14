import React, { useState } from 'react';
import { Sparkles, ArrowRight, Download, Eye, FileSpreadsheet, Lock, HelpCircle, CheckCircle, Smartphone, Layout, UserCheck } from 'lucide-react';
import { SLIDE_TEMPLATES } from '../utils';

interface LandingPageProps {
  onStartCreating: () => void;
  onSelectTier: (tier: 'free' | 'premium' | 'enterprise') => void;
  appTheme?: 'light' | 'dark';
}

export default function LandingPage({ onStartCreating, onSelectTier, appTheme = 'light' }: LandingPageProps) {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const faqs = [
    {
      q: "How does the Markdown converter work?",
      a: "Simply separate each of your slide contents using three dashes (---) in the text editor. SlideForge AI will parse titles, bullet lists, custom code blocks, tables, and even custom images automatically!"
    },
    {
      q: "Can I customize the generated PowerPoint slides?",
      a: "Absolutely. Once exported, SlideForge downloads a fully compatible PowerPoint (.pptx) file. You can open and edit texts, layouts, shapes, and images inside Microsoft PowerPoint, Apple Keynote, or Google Slides."
    },
    {
      q: "How is the AI image prompt synthesized?",
      a: "Our advanced server-side NLP engine analyzes the context of your slides (titles and texts) and auto-synthesizes high-fidelity prompt suggestions. It then renders customized digital art, graphics, or mockups instantly."
    },
    {
      q: "Are my presentations kept private?",
      a: "Yes. All drafted presentations are bound safely to your encrypted profile on our servers and are never made public unless you explicitly toggle the 'Public' switch."
    }
  ];

  const benefits = [
    {
      icon: Sparkles,
      title: "AI-Powered Prompts",
      desc: "Instant design suggestions and contextual imagery synthesized via server-side Gemini."
    },
    {
      icon: Layout,
      title: "Elegant Template Presets",
      desc: "Swappable themes including Sage Green, Burnt Sienna sunset, and Cyberpunk Neon."
    },
    {
      icon: FileSpreadsheet,
      title: "Perfect Table Parsing",
      desc: "Convert basic markdown tables (| Header |) into clean, editable PowerPoint tables."
    },
    {
      icon: Download,
      title: "Direct PPTX Downloads",
      desc: "Export real Vector-based presentation shapes, text runs, bullet configurations, and notes."
    }
  ];

  return (
    <div className={`min-h-screen font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-200 ${
      appTheme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Hero Section */}
      <section className={`relative overflow-hidden border-b pt-24 pb-20 px-6 transition-colors duration-200 ${
        appTheme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {/* Subtle grid and decorative circles from Sleek layout */}
        <div className={`absolute inset-0 bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-70 transition-colors duration-200 ${
          appTheme === 'dark'
            ? 'bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)]'
            : 'bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)]'
        }`} />
        <div className={`absolute top-12 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-3xl -z-10 transition-colors duration-200 ${
          appTheme === 'dark' ? 'bg-indigo-950/20' : 'bg-indigo-50/50'
        }`} />
        
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-6 shadow-sm transition-colors duration-200 ${
            appTheme === 'dark' ? 'bg-indigo-950 border border-indigo-900 text-indigo-300' : 'bg-indigo-50 border border-indigo-100 text-indigo-700'
          }`}>
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" /> Present in Seconds, Not Hours
          </div>
          
          <h1 className={`text-4xl md:text-6xl font-black tracking-tighter leading-[1.1] mb-6 transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
          }`}>
            Markdown to PowerPoint <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-600">
              Enhanced with AI Visuals
            </span>
          </h1>
          
          <p className={`text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed font-medium transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Write or paste simple markdown documents. Let SlideForge AI craft professional layouts, generate high-fidelity custom AI illustrations, and export true PPTX files instantly.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <button
              onClick={onStartCreating}
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:shadow-indigo-200/50 hover:scale-102 transition-all flex items-center gap-2 group cursor-pointer"
            >
              Start Forge Editor
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              href="#pricing"
              className={`px-8 py-4 border font-bold rounded-xl transition-all shadow-sm ${
                appTheme === 'dark'
                  ? 'bg-slate-850 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-800'
              }`}
            >
              See Pricing Plans
            </a>
          </div>

          {/* Interactive UI Preview Mockup in Sleek Outer Wrapper */}
          <div className={`mt-16 rounded-[32px] border p-3 shadow-2xl relative transition-colors duration-200 ${
            appTheme === 'dark' ? 'bg-slate-850 border-slate-800 shadow-none' : 'bg-white border-slate-200'
          }`}>
            <div className="absolute top-6 left-6 flex gap-1.5 z-20">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <div className="bg-slate-900 rounded-2xl overflow-hidden aspect-video relative flex border border-slate-800 shadow-inner">
              {/* Left Mock Editor */}
              <div className="w-1/3 border-r border-slate-800 p-5 text-left font-mono text-[10px] text-indigo-300/80 space-y-2 select-none bg-slate-950/80">
                <p className="text-slate-500"># Welcome Slide</p>
                <p className="text-emerald-300"># SlideForge AI</p>
                <p className="text-slate-300">Convert Markdown into elegant PPTX decks.</p>
                <p className="text-slate-500">---</p>
                <p className="text-slate-500">## Creative Presets</p>
                <p className="text-slate-300">- Cyberpunk Neon styles</p>
                <p className="text-slate-300">- Sage Green editorials</p>
                <p className="text-indigo-400">&lt;!-- image: Futuristic laptop --&gt;</p>
              </div>
              {/* Right Mock Slide */}
              <div className="flex-1 bg-white p-10 flex flex-col justify-between text-left text-slate-800 relative">
                <div>
                  <h3 className="text-2xl font-black tracking-tight text-slate-800 border-b border-indigo-100 pb-3 inline-block">
                    Creative Presets
                  </h3>
                  <ul className="mt-6 space-y-3 text-xs font-semibold text-slate-500">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      Cyberpunk Neon styles for high impact
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      Sage Green editorials for professional proposals
                    </li>
                  </ul>
                </div>
                <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  <span>SlideForge Preview</span>
                  <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg">AI Image Ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Feature Showcase */}
      <section className="py-20 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className={`text-3xl font-black tracking-tighter transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
          }`}>
            Engineered for Modern Presenters
          </h2>
          <p className={`text-xs mt-2 max-w-md mx-auto font-medium transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Focus purely on your message. SlideForge handles slide typography, sizing constraints, visual accents, and illustrations.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((b, idx) => (
            <div key={idx} className={`p-6 rounded-3xl border shadow-sm transition-all flex flex-col items-center text-center ring-1 ${
              appTheme === 'dark'
                ? 'bg-slate-900 border-slate-800 hover:border-indigo-900/50 ring-slate-900/50'
                : 'bg-white border-slate-100 hover:border-indigo-150 ring-slate-100/50'
            }`}>
              <div className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-5 shadow-sm transition-colors duration-200 ${
                appTheme === 'dark' ? 'bg-indigo-950/50 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
              }`}>
                <b.icon className="h-6 w-6" />
              </div>
              <h3 className={`font-bold text-sm mb-2 transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'
              }`}>{b.title}</h3>
              <p className={`text-xs leading-relaxed font-medium transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Template Gallery */}
      <section className="py-20 bg-slate-900 text-white px-6 rounded-t-[40px]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black tracking-tighter">Handcrafted Design Presets</h2>
            <p className="text-slate-400 text-xs mt-2 max-w-md mx-auto">Swap themes instantly. Typography, spacing, shapes, and color balances alter on-the-fly.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {SLIDE_TEMPLATES.map((t) => (
              <div key={t.id} className="bg-slate-950 rounded-3xl overflow-hidden border border-slate-800/80 flex flex-col group hover:border-slate-700 transition-all shadow-xl">
                <div className="aspect-video relative overflow-hidden bg-slate-950">
                  <img
                    src={t.preview}
                    alt={t.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                  />
                  <div className="absolute top-4 right-4 bg-slate-900/90 px-2.5 py-1 text-[9px] uppercase font-bold tracking-wider rounded-lg border border-white/10">
                    {t.tier === 'free' ? 'Free' : t.tier === 'premium' ? 'Premium' : 'Enterprise'}
                  </div>
                </div>
                <div className="p-5 flex justify-between items-center bg-slate-900">
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">{t.name}</h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-1" style={{ color: t.theme.accentColor }}>
                      {t.theme.fontFamily} Theme
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: t.theme.primaryColor }} title="Primary" />
                    <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: t.theme.accentColor }} title="Accent" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Comparison Table */}
      <section id="pricing" className="py-20 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className={`text-3xl font-black tracking-tighter transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
          }`}>Sleek Freemium Structure</h2>
          <p className={`text-xs mt-2 max-w-md mx-auto font-medium transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'
          }`}>Unlock unlimited exports, premium visual themes, and priority 4K image generation</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 items-stretch">
          {/* Free Tier */}
          <div className={`rounded-3xl border p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative ring-1 ${
            appTheme === 'dark'
              ? 'bg-slate-900 border-slate-800 ring-slate-800/50'
              : 'bg-white border-slate-200 ring-slate-100'
          }`}>
            <div>
              <span className={`px-3 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                appTheme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
              }`}>
                Basic Explorer
              </span>
              <h3 className={`text-2xl font-black mt-5 transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
              }`}>Free</h3>
              <p className={`text-xs mt-1 font-medium transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-400' : 'text-slate-400'
              }`}>Perfect to test markdown power.</p>
              
              <div className="my-6 flex items-baseline gap-1">
                <span className={`text-4xl font-black transition-colors duration-200 ${
                  appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
                }`}>$0</span>
                <span className={`text-xs font-bold transition-colors duration-200 ${
                  appTheme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                }`}>/ month</span>
              </div>

              <ul className={`space-y-4 text-xs border-t pt-6 font-semibold transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-300 border-slate-800' : 'text-slate-600 border-slate-100'
              }`}>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-500 shrink-0" /> 3 presentations per month
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-500 shrink-0" /> Max 15 slides per presentation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-500 shrink-0" /> 5 AI Images / month (Standard resolution)
                </li>
                <li className="flex items-center gap-2 text-slate-400 line-through">
                  <Lock className="h-3.5 w-3.5 shrink-0" /> Premium design presets (Warm, Neon)
                </li>
                <li className="flex items-center gap-2 text-slate-400 line-through">
                  <Lock className="h-3.5 w-3.5 shrink-0" /> No export watermark
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectTier('free')}
              className={`mt-8 w-full py-3 px-4 border rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                appTheme === 'dark'
                  ? 'border-slate-700 hover:border-indigo-800 hover:bg-indigo-950/20 text-slate-300 hover:text-indigo-400'
                  : 'border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/20 text-slate-700 hover:text-indigo-600'
              }`}
            >
              Get Started Free
            </button>
          </div>

          {/* Premium Tier */}
          <div className="bg-slate-900 text-white rounded-3xl p-8 flex flex-col justify-between shadow-xl ring-2 ring-indigo-500 relative transform md:-translate-y-2">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-500 to-emerald-500 text-white text-[10px] font-bold px-4 py-1.5 rounded-full uppercase tracking-wider shadow-md">
              Most Popular
            </div>
            <div>
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-xl text-[10px] font-bold uppercase tracking-wider">
                Elite Creator
              </span>
              <h3 className="text-2xl font-black mt-5 text-white">Premium</h3>
              <p className="text-slate-400 text-xs mt-1 font-medium">Unlimited templates and exports.</p>
              
              <div className="my-6 flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">$12</span>
                <span className="text-slate-400 text-xs font-bold">/ month</span>
              </div>

              <ul className="space-y-4 text-xs text-slate-300 border-t border-slate-800 pt-6 font-semibold">
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" /> Unlimited presentations
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" /> Up to 50 slides per presentation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" /> 100 high-res AI images / month
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" /> Full template preset unlocks
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" /> No watermark on exported PPTX
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectTier('premium')}
              className="mt-8 w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/35 hover:shadow-xl transition-all text-center cursor-pointer"
            >
              Upgrade to Premium
            </button>
          </div>

          {/* Enterprise Tier */}
          <div className={`rounded-3xl border p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative ring-1 ${
            appTheme === 'dark'
              ? 'bg-slate-900 border-slate-800 ring-slate-800/50'
              : 'bg-white border-slate-200 ring-slate-100'
          }`}>
            <div>
              <span className={`px-3 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                appTheme === 'dark' ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-50 text-emerald-600'
              }`}>
                Full Power Scale
              </span>
              <h3 className={`text-2xl font-black mt-5 transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
              }`}>Enterprise</h3>
              <p className={`text-xs mt-1 font-medium transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-400' : 'text-slate-400'
              }`}>High limits and tailored support.</p>
              
              <div className="my-6 flex items-baseline gap-1">
                <span className={`text-4xl font-black transition-colors duration-200 ${
                  appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
                }`}>$49</span>
                <span className={`text-xs font-bold transition-colors duration-200 ${
                  appTheme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                }`}>/ month</span>
              </div>

              <ul className={`space-y-4 text-xs border-t pt-6 font-semibold transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-300 border-slate-800' : 'text-slate-600 border-slate-100'
              }`}>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> Everything in Premium
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> Unlimited AI Image Generations
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> SSO & Dedicated Admin panel role
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> White-label presentations
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> API access & Custom Domain
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectTier('enterprise')}
              className={`mt-8 w-full py-3 px-4 border-2 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                appTheme === 'dark'
                  ? 'border-emerald-700 text-emerald-400 hover:bg-emerald-950/20'
                  : 'border-emerald-500 text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              Upgrade to Enterprise
            </button>
          </div>
        </div>
      </section>


      {/* Testimonials Section */}
      <section className={`py-20 px-6 border-t transition-colors duration-200 ${
        appTheme === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200/60'
      }`}>
        <div className="max-w-5xl mx-auto">
          <h2 className={`text-3xl font-black tracking-tighter text-center mb-12 transition-colors duration-200 ${
            appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
          }`}>What SlideForge Users Are Saying</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className={`p-8 rounded-3xl shadow-sm border ring-1 flex flex-col justify-between transition-colors duration-200 ${
              appTheme === 'dark'
                ? 'bg-slate-900 border-slate-800 ring-slate-800/50'
                : 'bg-white border-slate-100 ring-slate-100/50'
            }`}>
              <p className={`text-xs italic leading-relaxed font-medium transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-300' : 'text-slate-600'
              }`}>
                "Writing my talks in simple Markdown saves me hours. Swapping colors takes a single click, and downloading a vector PowerPoint instead of locked PDF slides is a total game changer!"
              </p>
              <div className="mt-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center font-black text-sm text-indigo-700">SR</div>
                <div>
                  <h4 className={`font-bold text-xs transition-colors duration-200 ${
                    appTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                  }`}>Sarah R.</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Senior Developer Relations Manager</p>
                </div>
              </div>
            </div>
            <div className={`p-8 rounded-3xl shadow-sm border ring-1 flex flex-col justify-between transition-colors duration-200 ${
              appTheme === 'dark'
                ? 'bg-slate-900 border-slate-800 ring-slate-800/50'
                : 'bg-white border-slate-100 ring-slate-100/50'
            }`}>
              <p className={`text-xs italic leading-relaxed font-medium transition-colors duration-200 ${
                appTheme === 'dark' ? 'text-slate-300' : 'text-slate-600'
              }`}>
                "The server-side prompt generator extracted complex concepts from my financial slides perfectly. Generated visuals looked incredibly corporate, polished, and crisp."
              </p>
              <div className="mt-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center font-black text-sm text-emerald-700">MD</div>
                <div>
                  <h4 className={`font-bold text-xs transition-colors duration-200 ${
                    appTheme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                  }`}>Marcus D.</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Venture Capital Associate</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20 px-6 max-w-3xl mx-auto">
        <h2 className={`text-3xl font-black tracking-tighter text-center mb-12 transition-colors duration-200 ${
          appTheme === 'dark' ? 'text-slate-100' : 'text-slate-800'
        }`}>Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((f, i) => (
            <div key={i} className={`border rounded-2xl overflow-hidden transition-all shadow-sm ring-1 ${
              appTheme === 'dark'
                ? 'bg-slate-900 border-slate-800 ring-slate-800/50'
                : 'bg-white border-slate-100 ring-slate-100/50'
            }`}>
              <button
                onClick={() => toggleFaq(i)}
                className={`w-full py-4.5 px-6 text-left font-bold text-sm flex justify-between items-center transition-all cursor-pointer ${
                  appTheme === 'dark' ? 'text-slate-200 hover:bg-slate-850' : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{f.q}</span>
                <span className={`text-indigo-600 font-mono text-lg transition-transform ${activeFaq === i ? 'rotate-45' : ''}`}>+</span>
              </button>
              {activeFaq === i && (
                <div className={`py-5 px-6 border-t text-xs leading-relaxed font-medium transition-colors duration-200 ${
                  appTheme === 'dark'
                    ? 'bg-slate-950/50 border-slate-800 text-slate-400'
                    : 'bg-slate-50/50 border-slate-100 text-slate-500'
                }`}>
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Elegant Footer */}
      <footer className="bg-slate-900 text-white py-16 px-6 border-t border-slate-800 rounded-t-[40px]">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <span className="font-black text-xl tracking-tighter text-white flex items-center gap-2 justify-center md:justify-start">
              <Sparkles className="h-5 w-5 text-indigo-400" /> SLIDEFORGE
            </span>
            <p className="text-slate-400 text-xs mt-2 font-medium max-w-xs leading-relaxed">Convert Markdown documents into beautiful vector PowerPoint decks with AI visuals.</p>
          </div>
          <div className="flex gap-4 text-xs text-slate-400 font-semibold">
            <a href="#pricing" className="hover:text-indigo-400 transition-colors">Pricing</a>
            <span>•</span>
            <span className="cursor-pointer hover:text-indigo-400 transition-colors" onClick={onStartCreating}>Forge Editor</span>
            <span>•</span>
            <span>Privacy Policy</span>
          </div>
          <p className="text-slate-500 text-[10px] font-mono">© 2026 SLIDEFORGE. Crafted with extreme premium styling.</p>
        </div>
      </footer>
    </div>
  );
}

