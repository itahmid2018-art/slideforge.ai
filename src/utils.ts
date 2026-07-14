import { SlideParsed, SlideTemplate, SlideType } from './types';
import pptxgen from 'pptxgenjs';

// Predefined Themes/Templates matching various professional aesthetic directions
export const SLIDE_TEMPLATES: SlideTemplate[] = [
  {
    id: "corporate-blue",
    name: "Corporate Blue",
    tier: "free",
    preview: "https://images.unsplash.com/photo-1557683316-973673baf926?w=400&auto=format&fit=crop&q=60",
    theme: {
      primaryColor: "#0F2027",      // Deep Navy
      secondaryColor: "#203A43",    // Teal Navy
      accentColor: "#2C5364",       // Soft Cyan
      backgroundColor: "#F4F7F6",   // Off-white
      textColor: "#1A252C",         // Charcoal
      fontFamily: "Inter"
    }
  },
  {
    id: "minimal-charcoal",
    name: "Minimalist Charcoal",
    tier: "free",
    preview: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop&q=60",
    theme: {
      primaryColor: "#111111",      // Near Black
      secondaryColor: "#333333",    // Dark Gray
      accentColor: "#666666",       // Medium Gray
      backgroundColor: "#FFFFFF",   // Crisp White
      textColor: "#111111",         // Crisp Black
      fontFamily: "Fira Code"
    }
  },
  {
    id: "sunset-warm",
    name: "Warm Editorial",
    tier: "premium",
    preview: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=60",
    theme: {
      primaryColor: "#4A2E2B",      // Deep Ochre/Aubergine
      secondaryColor: "#B85A38",    // Burnt Sienna
      accentColor: "#E28F6B",       // Peach Accent
      backgroundColor: "#FDFBF7",   // Warm Cream
      textColor: "#2D1D1B",         // Deep Warm Brown
      fontFamily: "Playfair Display"
    }
  },
  {
    id: "creative-neon",
    name: "Cyberpunk Tech",
    tier: "premium",
    preview: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&auto=format&fit=crop&q=60",
    theme: {
      primaryColor: "#0D0C1D",      // Midnight Blue
      secondaryColor: "#1A1A3A",    // Deep Cyber Blue
      accentColor: "#00F0FF",       // Electric Neon Cyan
      backgroundColor: "#050510",   // True Dark
      textColor: "#E2E8F0",         // Pale Slate
      fontFamily: "Space Grotesk"
    }
  },
  {
    id: "sage-green",
    name: "Sage Editorial",
    tier: "enterprise",
    preview: "https://images.unsplash.com/photo-1604871000636-074fa5117945?w=400&auto=format&fit=crop&q=60",
    theme: {
      primaryColor: "#2F3E36",      // Deep Forest Green
      secondaryColor: "#52796F",    // Muted Sage
      accentColor: "#84A98C",       // Light Muted Sage
      backgroundColor: "#F6F9F6",   // Pale Sage Tint
      textColor: "#252B28",         // Sage Charcoal
      fontFamily: "Inter"
    }
  }
];

/**
 * Parses markdown into individual SlideParsed structures
 */
export function parseMarkdownToSlides(markdown: string): SlideParsed[] {
  if (!markdown) return [];

  // Split content by three or more dashes (markdown slide separation) on their own lines
  const rawSlides = markdown.split(/\n\s*---\s*\n/g);
  const parsedSlides: SlideParsed[] = [];

  rawSlides.forEach((rawContent, index) => {
    const lines = rawContent.split("\n");
    let title = "";
    const bullets: string[] = [];
    let content = "";
    let codeStr = "";
    let inCodeBlock = false;
    let codeLanguage = "";
    let speakerNotes = "";
    let imageUrl = "";
    let imagePrompt = "";

    const tableHeaders: string[] = [];
    const tableRows: string[][] = [];

    lines.forEach(line => {
      const trimmed = line.trim();

      // Parse Custom Image Comments: <!-- image: Prompt Description -->
      if (trimmed.startsWith("<!--") && trimmed.endsWith("-->")) {
        const commentContent = trimmed.substring(4, trimmed.length - 3).trim();
        if (commentContent.startsWith("image:")) {
          imagePrompt = commentContent.replace("image:", "").trim();
        } else if (commentContent.startsWith("speaker:") || commentContent.startsWith("notes:")) {
          speakerNotes += (speakerNotes ? "\n" : "") + commentContent.replace(/^(speaker|notes):/, "").trim();
        }
        return;
      }

      // Check standard markdown images: ![alt](url)
      const imgMatch = line.match(/!\[(.*?)\]\((.*?)\)/);
      if (imgMatch) {
        imageUrl = imgMatch[2];
        if (!imagePrompt) imagePrompt = imgMatch[1];
        return;
      }

      // Parse code block
      if (trimmed.startsWith("```")) {
        if (inCodeBlock) {
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLanguage = trimmed.substring(3).trim();
        }
        return;
      }

      if (inCodeBlock) {
        codeStr += line + "\n";
        return;
      }

      // Parse Slide Title
      if (trimmed.startsWith("# ") && !title) {
        title = trimmed.substring(2).trim();
        return;
      } else if (trimmed.startsWith("## ") && !title) {
        title = trimmed.substring(3).trim();
        return;
      } else if (trimmed.startsWith("### ") && !title) {
        title = trimmed.substring(4).trim();
        return;
      }

      // Parse bullets
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        bullets.push(trimmed.substring(2).trim());
        return;
      } else if (trimmed.match(/^\d+\.\s/)) {
        bullets.push(trimmed.replace(/^\d+\.\s/, "").trim());
        return;
      }

      // Parse Speaker notes written in plaintext
      if (trimmed.toLowerCase().startsWith("notes:") || trimmed.toLowerCase().startsWith("speaker notes:")) {
        speakerNotes += (speakerNotes ? "\n" : "") + trimmed.replace(/^(notes|speaker notes):/i, "").trim();
        return;
      }

      // Parse tables
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        // Skip separator rows like | :--- | :---: |
        if (trimmed.includes("---")) return;

        const cells = trimmed
          .split("|")
          .map(cell => cell.trim())
          .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1); // remove outer empty items

        if (tableHeaders.length === 0) {
          tableHeaders.push(...cells);
        } else {
          tableRows.push(cells);
        }
        return;
      }

      // Parse generic content text
      if (trimmed && !trimmed.startsWith("---")) {
        content += (content ? "\n" : "") + trimmed;
      }
    });

    // Determine type based on items
    let type: SlideType = 'content';
    if (index === 0 && parsedSlides.length === 0) {
      type = 'title';
    } else if (codeStr) {
      type = 'code';
    } else if (tableRows.length > 0) {
      type = 'table';
    } else if (imageUrl || imagePrompt) {
      type = parsedSlides.length % 2 === 0 ? 'image-left' : 'image-right';
    } else if (bullets.length === 0 && content.length > 80 && content.length < 200) {
      type = 'quote';
    }

    parsedSlides.push({
      id: "slide_" + index + "_" + Math.random().toString(36).substr(2, 4),
      type,
      title: title || `Slide ${index + 1}`,
      bullets,
      content,
      code: codeStr ? { language: codeLanguage, code: codeStr.trim() } : undefined,
      table: tableHeaders.length > 0 ? { headers: tableHeaders, rows: tableRows } : undefined,
      imageUrl: imageUrl || undefined,
      imagePrompt: imagePrompt || undefined,
      speakerNotes: speakerNotes || undefined
    });
  });

  return parsedSlides;
}

/**
 * Generates and downloads PPTX presentation using pptxgenjs library
 */
export async function exportToPowerPoint(
  title: string,
  slides: SlideParsed[],
  template: SlideTemplate,
  includeWatermark: boolean
): Promise<void> {
  const pptx = new pptxgen();

  pptx.layout = 'LAYOUT_16x9';
  pptx.defineLayout({ name: 'LAYOUT_16x9', width: 13.33, height: 7.5 });

  const theme = template.theme;

  slides.forEach((slide, index) => {
    const pptxSlide = pptx.addSlide();

    // Slide background: support solid background
    pptxSlide.background = { fill: theme.backgroundColor };

    // Apply header/titles
    if (slide.type === 'title') {
      // Large Title Slide
      pptxSlide.addText(slide.title || title || "Presentation", {
        x: 1.0,
        y: 2.2,
        w: 11.33,
        h: 1.5,
        fontSize: 48,
        bold: true,
        fontFace: theme.fontFamily,
        color: theme.primaryColor,
        align: 'center'
      });

      if (slide.content) {
        pptxSlide.addText(slide.content, {
          x: 1.0,
          y: 3.8,
          w: 11.33,
          h: 1.0,
          fontSize: 20,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'center'
        });
      }

      // Accent shape
      pptxSlide.addShape(pptx.ShapeType.rect, {
        x: 4.66,
        y: 5.2,
        w: 4.0,
        h: 0.1,
        fill: { color: theme.accentColor }
      });
    } else {
      // Slide Title (Standard)
      pptxSlide.addText(slide.title, {
        x: 0.8,
        y: 0.5,
        w: 11.73,
        h: 0.8,
        fontSize: 32,
        bold: true,
        fontFace: theme.fontFamily,
        color: theme.primaryColor
      });

      // Divide line
      pptxSlide.addShape(pptx.ShapeType.rect, {
        x: 0.8,
        y: 1.3,
        w: 3.0,
        h: 0.05,
        fill: { color: theme.accentColor }
      });

      // Different slide types
      if (slide.type === 'code') {
        // Render Code block
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: 0.8,
          y: 1.7,
          w: 11.73,
          h: 4.8,
          fill: { color: "#1E1E1E" }
        });

        pptxSlide.addText(slide.code?.code || "", {
          x: 1.1,
          y: 1.9,
          w: 11.13,
          h: 4.4,
          fontSize: 14,
          fontFace: "Courier New",
          color: "#00FF00",
          align: 'left'
        });
      } else if (slide.type === 'table' && slide.table) {
        // Render Table
        const rows = [
          slide.table.headers.map(h => ({ text: h })),
          ...slide.table.rows.map(row => row.map(cell => ({ text: cell })))
        ];

        pptxSlide.addTable(rows, {
          x: 0.8,
          y: 1.8,
          w: 11.73,
          h: 4.5,
          border: { pt: 1, color: "#CCCCCC" },
          fontSize: 14,
          fontFace: theme.fontFamily
        });
      } else if ((slide.type === 'image-left' || slide.type === 'image-right') && (slide.imageUrl || slide.imageUrl === '')) {
        // Image Slides
        const isLeft = slide.type === 'image-left';
        const imgX = isLeft ? 0.8 : 7.0;
        const textX = isLeft ? 7.0 : 0.8;

        // Render simulated placeholder or user-generated image
        // pptxgenjs requires absolute image URLs
        const sampleImgUrl = slide.imageUrl || "https://picsum.photos/seed/slide/800/600";
        
        try {
          pptxSlide.addImage({
            path: sampleImgUrl,
            x: imgX,
            y: 1.7,
            w: 5.5,
            h: 4.5,
            altText: slide.imagePrompt || slide.imageAlt || "AI Generated Imagery"
          });
        } catch (e) {
          // Fallback if image fails load
          pptxSlide.addShape(pptx.ShapeType.rect, {
            x: imgX,
            y: 1.7,
            w: 5.5,
            h: 4.5,
            fill: { color: "#E2E8F0" }
          });
          pptxSlide.addText("[ AI Image Generation Content / Link ]", {
            x: imgX,
            y: 3.5,
            w: 5.5,
            h: 1,
            color: "#64748B",
            align: 'center'
          });
        }

        // Accompanying Bullets/Texts
        let bodyText = slide.content || "";
        if (slide.bullets && slide.bullets.length > 0) {
          bodyText += "\n\n" + slide.bullets.map(b => `• ${b}`).join("\n");
        }

        pptxSlide.addText(bodyText, {
          x: textX,
          y: 1.7,
          w: 5.5,
          h: 4.5,
          fontSize: 18,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'left'
        });
      } else if (slide.type === 'quote') {
        // Center centered single text quote block
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: 1.5,
          y: 2.0,
          w: 10.33,
          h: 3.8,
          fill: { color: "#EAECEB" }
        });

        pptxSlide.addText(`“ ${slide.content} ”`, {
          x: 2.0,
          y: 2.5,
          w: 9.33,
          h: 2.8,
          fontSize: 24,
          italic: true,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'center'
        });
      } else {
        // Standard Content Slide (Text & Bullets)
        let bodyText = slide.content || "";
        const bulletObjects = slide.bullets.map(b => ({ text: b, options: { bullet: true, indent: 20 } }));

        if (bodyText) {
          pptxSlide.addText(bodyText, {
            x: 0.8,
            y: 1.7,
            w: 11.73,
            h: 1.2,
            fontSize: 18,
            fontFace: theme.fontFamily,
            color: theme.textColor
          });
        }

        if (bulletObjects.length > 0) {
          pptxSlide.addText(bulletObjects, {
            x: 0.8,
            y: bodyText ? 3.0 : 1.7,
            w: 11.73,
            h: bodyText ? 3.2 : 4.5,
            fontSize: 16,
            fontFace: theme.fontFamily,
            color: theme.textColor,
            lineSpacing: 24
          });
        }
      }
    }

    // Embed speaker notes if present
    if (slide.speakerNotes) {
      pptxSlide.addNotes(slide.speakerNotes);
    }

    // Add SlideForge AI watermark on free tier
    if (includeWatermark) {
      pptxSlide.addText("Created with SlideForge AI (Free Plan)", {
        x: 0.5,
        y: 7.1,
        w: 12.33,
        h: 0.3,
        fontSize: 10,
        fontFace: "Inter",
        color: "#94A3B8",
        align: 'right'
      });
    }
  });

  // Export File
  const cleanedTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  await pptx.writeFile({ fileName: `slideforge_${cleanedTitle || 'presentation'}.pptx` });
}

/**
 * Generates PPTX representation as an in-memory Blob (crucial for zipping)
 */
export async function generatePPTXBlob(
  title: string,
  slides: SlideParsed[],
  template: SlideTemplate
): Promise<Blob> {
  const pptx = new pptxgen();

  pptx.layout = 'LAYOUT_16x9';
  pptx.defineLayout({ name: 'LAYOUT_16x9', width: 13.33, height: 7.5 });

  const theme = template.theme;

  slides.forEach((slide) => {
    const pptxSlide = pptx.addSlide();
    pptxSlide.background = { fill: theme.backgroundColor };

    if (slide.type === 'title') {
      pptxSlide.addText(slide.title || title || "Presentation", {
        x: 1.0,
        y: 2.2,
        w: 11.33,
        h: 1.5,
        fontSize: 48,
        bold: true,
        fontFace: theme.fontFamily,
        color: theme.primaryColor,
        align: 'center'
      });

      if (slide.content) {
        pptxSlide.addText(slide.content, {
          x: 1.0,
          y: 3.8,
          w: 11.33,
          h: 1.0,
          fontSize: 20,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'center'
        });
      }

      pptxSlide.addShape(pptx.ShapeType.rect, {
        x: 4.66,
        y: 5.2,
        w: 4.0,
        h: 0.1,
        fill: { color: theme.accentColor }
      });
    } else {
      pptxSlide.addText(slide.title, {
        x: 0.8,
        y: 0.5,
        w: 11.73,
        h: 0.8,
        fontSize: 32,
        bold: true,
        fontFace: theme.fontFamily,
        color: theme.primaryColor
      });

      pptxSlide.addShape(pptx.ShapeType.rect, {
        x: 0.8,
        y: 1.3,
        w: 3.0,
        h: 0.05,
        fill: { color: theme.accentColor }
      });

      if (slide.type === 'code') {
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: 0.8,
          y: 1.7,
          w: 11.73,
          h: 4.8,
          fill: { color: "#1E1E1E" }
        });

        pptxSlide.addText(slide.code?.code || "", {
          x: 1.1,
          y: 1.9,
          w: 11.13,
          h: 4.4,
          fontSize: 14,
          fontFace: "Courier New",
          color: "#00FF00",
          align: 'left'
        });
      } else if (slide.type === 'table' && slide.table) {
        const rows = [
          slide.table.headers.map(h => ({ text: h })),
          ...slide.table.rows.map(row => row.map(cell => ({ text: cell })))
        ];

        pptxSlide.addTable(rows, {
          x: 0.8,
          y: 1.8,
          w: 11.73,
          h: 4.5,
          border: { pt: 1, color: "#CCCCCC" },
          fontSize: 14,
          fontFace: theme.fontFamily
        });
      } else if ((slide.type === 'image-left' || slide.type === 'image-right') && (slide.imageUrl || slide.imageUrl === '')) {
        const isLeft = slide.type === 'image-left';
        const imgX = isLeft ? 0.8 : 7.0;
        const textX = isLeft ? 7.0 : 0.8;
        const sampleImgUrl = slide.imageUrl || "https://picsum.photos/seed/slide/800/600";
        
        try {
          pptxSlide.addImage({
            path: sampleImgUrl,
            x: imgX,
            y: 1.7,
            w: 5.5,
            h: 4.5,
            altText: slide.imagePrompt || slide.imageAlt || "AI Generated Imagery"
          });
        } catch (e) {
          pptxSlide.addShape(pptx.ShapeType.rect, {
            x: imgX,
            y: 1.7,
            w: 5.5,
            h: 4.5,
            fill: { color: "#E2E8F0" }
          });
        }

        let bodyText = slide.content || "";
        if (slide.bullets && slide.bullets.length > 0) {
          bodyText += "\n\n" + slide.bullets.map(b => `• ${b}`).join("\n");
        }

        pptxSlide.addText(bodyText, {
          x: textX,
          y: 1.7,
          w: 5.5,
          h: 4.5,
          fontSize: 18,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'left'
        });
      } else if (slide.type === 'quote') {
        pptxSlide.addShape(pptx.ShapeType.roundRect, {
          x: 1.5,
          y: 2.0,
          w: 10.33,
          h: 3.8,
          fill: { color: "#EAECEB" }
        });

        pptxSlide.addText(`“ ${slide.content} ”`, {
          x: 2.0,
          y: 2.5,
          w: 9.33,
          h: 2.8,
          fontSize: 24,
          italic: true,
          fontFace: theme.fontFamily,
          color: theme.textColor,
          align: 'center'
        });
      } else {
        let bodyText = slide.content || "";
        const bulletObjects = slide.bullets.map(b => ({ text: b, options: { bullet: true, indent: 20 } }));

        if (bodyText) {
          pptxSlide.addText(bodyText, {
            x: 0.8,
            y: 1.7,
            w: 11.73,
            h: 1.2,
            fontSize: 18,
            fontFace: theme.fontFamily,
            color: theme.textColor
          });
        }

        if (bulletObjects.length > 0) {
          pptxSlide.addText(bulletObjects, {
            x: 0.8,
            y: bodyText ? 3.0 : 1.7,
            w: 11.73,
            h: bodyText ? 3.2 : 4.5,
            fontSize: 16,
            fontFace: theme.fontFamily,
            color: theme.textColor,
            lineSpacing: 24
          });
        }
      }
    }

    if (slide.speakerNotes) {
      pptxSlide.addNotes(slide.speakerNotes);
    }
  });

  const blob = await pptx.write({ outputType: 'blob' }) as Blob;
  return blob;
}

/**
 * Generates DOCX representation styled for MS Word with clear page breaks
 */
export function generateDocxBlob(title: string, slides: SlideParsed[]): Blob {
  let html = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <title>${title}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.6; margin: 40px; }
        h1 { color: #0F2027; text-align: center; margin-bottom: 20px; font-size: 26pt; font-weight: bold; }
        h2 { color: #203A43; border-bottom: 2px solid #2C5364; padding-bottom: 5px; margin-top: 30px; font-size: 18pt; font-weight: bold; }
        h3 { color: #2C5364; margin-top: 15px; font-size: 13pt; font-weight: bold; }
        p { font-size: 11pt; color: #333333; margin-bottom: 8px; }
        ul { margin-bottom: 15px; padding-left: 20px; }
        li { font-size: 11pt; color: #333333; margin-bottom: 4px; }
        pre { background-color: #F4F7F6; border: 1px solid #CCCCCC; padding: 10px; font-family: 'Courier New', monospace; font-size: 9.5pt; }
        table { border-collapse: collapse; width: 100%; margin-top: 15px; margin-bottom: 15px; }
        th { background-color: #0F2027; color: #FFFFFF; font-weight: bold; text-align: left; padding: 8px; border: 1px solid #CCCCCC; font-size: 10pt; }
        td { padding: 8px; border: 1px solid #CCCCCC; font-size: 10pt; }
        .slide-break { page-break-after: always; }
        .notes-section { margin-top: 15px; background-color: #FFFBF0; border-left: 3px solid #D97706; padding: 8px; font-style: italic; font-size: 10pt; }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      <p style="text-align: center; color: #666666; font-size: 12pt; margin-bottom: 40px;">Converted Presentation Document Outline</p>
      <div class="slide-break"></div>
  `;

  slides.forEach((slide, idx) => {
    html += `<h2>Slide ${idx + 1}: ${slide.title}</h2>`;
    
    if (slide.content) {
      html += `<p>${slide.content.replace(/\n/g, '<br/>')}</p>`;
    }

    if (slide.bullets && slide.bullets.length > 0) {
      html += `<ul>`;
      slide.bullets.forEach(bullet => {
        html += `<li>${bullet}</li>`;
      });
      html += `</ul>`;
    }

    if (slide.type === 'code' && slide.code) {
      html += `<pre><code>${slide.code.code}</code></pre>`;
    }

    if (slide.type === 'table' && slide.table) {
      html += `<table><thead><tr>`;
      slide.table.headers.forEach(h => {
        html += `<th>${h}</th>`;
      });
      html += `</tr></thead><tbody>`;
      slide.table.rows.forEach(row => {
        html += `<tr>`;
        row.forEach(cell => {
          html += `<td>${cell}</td>`;
        });
        html += `</tr>`;
      });
      html += `</tbody></table>`;
    }

    if ((slide.type === 'image-left' || slide.type === 'image-right' || slide.imagePrompt || slide.imageUrl) && (slide.imagePrompt || slide.imageAlt)) {
      const displayAlt = slide.imageAlt || slide.imagePrompt;
      html += `<p style="font-size: 10.5pt; color: #555555; font-style: italic; margin-top: 10px; padding: 6px 12px; background-color: #F3F4F6; border-left: 3px solid #6366F1;"><strong>Slide Image Caption/Alt Text:</strong> ${displayAlt}</p>`;
    }

    if (slide.speakerNotes) {
      html += `<div class="notes-section"><strong>Speaker Notes:</strong> ${slide.speakerNotes}</div>`;
    }

    if (idx < slides.length - 1) {
      html += `<div class="slide-break"></div>`;
    }
  });

  html += `</body></html>`;

  return new Blob([html], { type: 'application/msword' });
}

/**
 * Generates plain text representation of the slides
 */
export function generateTxtBlob(title: string, slides: SlideParsed[]): Blob {
  let txt = `================================================================================\n`;
  txt += `PRESENTATION OUTLINE: ${title.toUpperCase()}\n`;
  txt += `================================================================================\n\n`;

  slides.forEach((slide, idx) => {
    txt += `--------------------------------------------------------------------------------\n`;
    txt += `SLIDE ${idx + 1}: ${slide.title.toUpperCase()} [Layout: ${slide.type}]\n`;
    txt += `--------------------------------------------------------------------------------\n`;
    
    if (slide.content) {
      txt += `${slide.content}\n\n`;
    }

    if (slide.bullets && slide.bullets.length > 0) {
      slide.bullets.forEach(bullet => {
        txt += `• ${bullet}\n`;
      });
      txt += `\n`;
    }

    if (slide.type === 'code' && slide.code) {
      txt += `CODE BLOCK [${slide.code.language}]:\n`;
      txt += `\`\`\`\n${slide.code.code}\n\`\`\`\n\n`;
    }

    if (slide.type === 'table' && slide.table) {
      txt += `TABLE:\n`;
      const colWidths = slide.table.headers.map((h, colIdx) => {
        const rowVals = slide.table!.rows.map(r => r[colIdx] || '');
        return Math.max(h.length, ...rowVals.map(v => v.length));
      });

      const headerStr = slide.table.headers.map((h, i) => h.padEnd(colWidths[i])).join(" | ");
      txt += `| ${headerStr} |\n`;
      txt += `| ` + colWidths.map(w => "-".repeat(w)).join(" | ") + ` |\n`;

      slide.table.rows.forEach(row => {
        const rowStr = row.map((cell, i) => cell.padEnd(colWidths[i] || 10)).join(" | ");
        txt += `| ${rowStr} |\n`;
      });
      txt += `\n`;
    }

    if (slide.speakerNotes) {
      txt += `SPEAKER NOTES:\n${slide.speakerNotes}\n\n`;
    }

    txt += `\n`;
  });

  return new Blob([txt], { type: 'text/plain;charset=utf-8' });
}

/**
 * Generates printable HTML containing page-breaks and slide-canvas structures
 * for clean high-fidelity PDF printing
 */
export function generatePdfHtmlBlob(title: string, slides: SlideParsed[], template: SlideTemplate): Blob {
  const theme = template.theme;
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title} - PDF Print</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Playfair+Display:ital,wght@0,600;0,800;1,400&family=Space+Grotesk:wght@500;700&family=Fira+Code&display=swap');
        
        @page {
          size: 11in 6.18in; /* Landscape 16:9 ratio style */
          margin: 0;
        }
        body {
          margin: 0;
          padding: 0;
          background-color: #1E293B;
          font-family: ${theme.fontFamily || 'Inter'}, sans-serif;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .slide-page {
          width: 11in;
          height: 6.18in;
          box-sizing: border-box;
          padding: 0.6in;
          background-color: ${theme.backgroundColor};
          color: ${theme.textColor};
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          page-break-after: always;
          overflow: hidden;
        }
        h1.title-main {
          font-size: 38pt;
          font-weight: 800;
          color: ${theme.primaryColor};
          text-align: center;
          margin-top: 1.2in;
          margin-bottom: 10px;
        }
        p.title-sub {
          font-size: 16pt;
          text-align: center;
          opacity: 0.8;
          max-width: 80%;
          margin: 0 auto;
        }
        .accent-bar {
          width: 2.5in;
          height: 5px;
          background-color: ${theme.accentColor};
          margin: 30px auto 0 auto;
          border-radius: 99px;
        }
        h2.slide-header {
          font-size: 24pt;
          font-weight: 800;
          color: ${theme.primaryColor};
          margin: 0 0 10px 0;
        }
        .header-bar {
          width: 1.5in;
          height: 3px;
          background-color: ${theme.accentColor};
          margin-bottom: 25px;
        }
        .slide-body {
          flex: 1;
          font-size: 13pt;
          line-height: 1.6;
        }
        ul {
          margin: 15px 0;
          padding-left: 25px;
        }
        li {
          margin-bottom: 8px;
        }
        pre {
          background-color: #1E1E1E;
          color: #00FF00;
          padding: 15px;
          border-radius: 8px;
          font-family: 'Fira Code', 'Courier New', monospace;
          font-size: 11pt;
          overflow: auto;
          margin-top: 15px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }
        th {
          background-color: ${theme.primaryColor};
          color: #FFFFFF;
          padding: 10px;
          text-align: left;
          font-size: 11pt;
        }
        td {
          padding: 10px;
          border-bottom: 1px solid #E2E8F0;
          font-size: 11pt;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          font-size: 9pt;
          font-family: 'Fira Code', monospace;
          opacity: 0.5;
          border-top: 1px solid rgba(0,0,0,0.06);
          padding-top: 10px;
        }
        .quote-box {
          background-color: rgba(0, 0, 0, 0.03);
          border-radius: 12px;
          padding: 30px;
          text-align: center;
          font-style: italic;
          font-size: 18pt;
          margin-top: 40px;
        }
        .flex-row-layout {
          display: flex;
          gap: 30px;
          height: 100%;
        }
        .col-half {
          flex: 1;
        }
        .img-placeholder {
          background-color: #E2E8F0;
          border-radius: 10px;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748B;
          font-weight: bold;
          font-size: 11pt;
        }
        .img-tag {
          width: 100%;
          height: 100%;
          object-cover: cover;
          border-radius: 10px;
        }
        @media print {
          body {
            background-color: transparent;
          }
          .print-btn-container {
            display: none !important;
          }
        }
        .print-btn-container {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 9999;
          background-color: rgba(15, 23, 42, 0.9);
          padding: 12px 20px;
          border-radius: 50px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.2);
          display: flex;
          gap: 10px;
          align-items: center;
          color: white;
          font-family: 'Inter', sans-serif;
          font-size: 12px;
        }
        .btn-action {
          background-color: #4F46E5;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 20px;
          font-weight: bold;
          cursor: pointer;
          transition: background-color 0.2s;
        }
        .btn-action:hover {
          background-color: #4338CA;
        }
      </style>
    </head>
    <body>
      <div class="print-btn-container">
        <span>Ready to save? Press <strong>Ctrl + P</strong> (Cmd + P) and choose "Save as PDF"</span>
        <button class="btn-action" onclick="window.print()">Print / Save PDF</button>
      </div>
  `;

  slides.forEach((slide, idx) => {
    html += `<div class="slide-page">`;
    
    if (slide.type === 'title') {
      html += `
        <div style="flex: 1;">
          <h1 class="title-main">${slide.title || title}</h1>
          ${slide.content ? `<p class="title-sub">${slide.content}</p>` : ''}
          <div class="accent-bar"></div>
        </div>
      `;
    } else {
      html += `
        <div>
          <h2 class="slide-header">${slide.title}</h2>
          <div class="header-bar"></div>
        </div>
        <div class="slide-body">
      `;

      if (slide.type === 'code') {
        html += `<pre>${slide.code?.code || ''}</pre>`;
      } else if (slide.type === 'table' && slide.table) {
        html += `<table><thead><tr>`;
        slide.table.headers.forEach(h => {
          html += `<th>${h}</th>`;
        });
        html += `</tr></thead><tbody>`;
        slide.table.rows.forEach(row => {
          html += `<tr>`;
          row.forEach(cell => {
            html += `<td>${cell}</td>`;
          });
          html += `</tr>`;
        });
        html += `</tbody></table>`;
      } else if (slide.type === 'quote') {
        html += `<div class="quote-box">“ ${slide.content} ”</div>`;
      } else if ((slide.type === 'image-left' || slide.type === 'image-right') && (slide.imageUrl || slide.imageUrl === '')) {
        const isLeft = slide.type === 'image-left';
        const displayAlt = slide.imageAlt || slide.imagePrompt || '';
        const imgBlock = slide.imageUrl 
          ? `<div style="display: flex; flex-direction: column; gap: 8px; height: 100%;">
               <img class="img-tag" src="${slide.imageUrl}" alt="${displayAlt}" style="flex: 1; min-height: 0; object-fit: cover; border-radius: 8px;"/>
               ${displayAlt ? `<p style="font-size: 10pt; opacity: 0.7; text-align: center; margin: 0; font-style: italic;">Caption: ${displayAlt}</p>` : ''}
             </div>`
          : `<div class="img-placeholder" style="display: flex; flex-direction: column; gap: 8px;">
               <div>[ Contextual AI Slide Image ]</div>
               ${displayAlt ? `<div style="font-size: 10pt; opacity: 0.7; text-align: center; font-style: italic; font-weight: normal; margin-top: 4px;">Alt Text: ${displayAlt}</div>` : ''}
             </div>`;
          
        const textBlock = `
          <div style="display:flex; flex-direction:column; justify-content:center; height:100%;">
            ${slide.content ? `<p>${slide.content}</p>` : ''}
            ${slide.bullets && slide.bullets.length > 0 ? `
              <ul>
                ${slide.bullets.map(b => `<li>${b}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
        `;

        html += `
          <div class="flex-row-layout">
            <div class="col-half">${isLeft ? imgBlock : textBlock}</div>
            <div class="col-half">${isLeft ? textBlock : imgBlock}</div>
          </div>
        `;
      } else {
        // Standard bullet text
        html += `
          ${slide.content ? `<p>${slide.content}</p>` : ''}
          ${slide.bullets && slide.bullets.length > 0 ? `
            <ul>
              ${slide.bullets.map(b => `<li>${b}</li>`).join('')}
            </ul>
          ` : ''}
        `;
      }

      html += `</div>`; // slide-body
    }

    html += `
        <div class="footer">
          <span>${title}</span>
          <span>Slide ${idx + 1} of ${slides.length}</span>
        </div>
      </div>
    `;
  });

  html += `
    </body>
    </html>
  `;

  return new Blob([html], { type: 'text/html;charset=utf-8' });
}

