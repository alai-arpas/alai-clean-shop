import { Injectable } from '@angular/core';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { Marked } from 'marked';
import { C4LevelId } from '../domain/c4-diagram.model';

hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('css', css);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);

@Injectable({ providedIn: 'root' })
export class MarkdownRendererService {
  renderMarkdown(markdown: string, currentDocPath: string): string {
    // Strip the redundant markdown-only "Navigazione:" line because the Angular sidebar handles navigation cleanly
    const cleaned = markdown.replace(/^\*\*Navigazione:\*\* .+$/m, '');

    const marked = new Marked({
      gfm: true,
      breaks: false,
      renderer: {
        code: ({ text, lang }) => {
          const language = (lang ?? '').trim().toLowerCase();
          if (language === 'mermaid') {
            const targetLevel = this.inferC4Target(text, currentDocPath);
            return `
              <div class="my-5 rounded-xl border border-teal-200 bg-teal-50/60 p-4 not-prose">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="font-display text-sm font-semibold text-slate-900">Diagramma architetturale disponibile in versione interattiva</p>
                    <p class="mt-0.5 text-xs text-slate-600">Zoomabile, navigabile al tocco e con ispezione dei file sorgente al clic.</p>
                  </div>
                  <button type="button" data-open-c4="${targetLevel}" class="shrink-0 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer">
                    Apri Diagramma Interattivo
                  </button>
                </div>
              </div>
            `;
          }

          const highlighted =
            language && hljs.getLanguage(language)
              ? hljs.highlight(text, { language }).value
              : this.escapeHtml(text);

          return `<pre class="study-pre"><code class="hljs language-${this.escapeHtml(language || 'text')}">${highlighted}</code></pre>`;
        },
        link({ href, title, tokens }) {
          const text = this.parser.parseInline(tokens);
          const safeHref = href ?? '';
          const titleAttr = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
          if (/^https?:\/\//i.test(safeHref)) {
            return `<a href="${safeHref}"${titleAttr} target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
          }
          return `<a href="${safeHref}"${titleAttr}>${text}</a>`;
        },
      },
    });

    const rawHtml = marked.parse(cleaned) as string;
    return DOMPurify.sanitize(rawHtml, {
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style', 'form'],
      ALLOW_UNKNOWN_PROTOCOLS: false,
      ADD_ATTR: ['data-open-c4', 'target', 'rel'],
    });
  }

  highlightCode(code: string, language: string): string {
    const lang = language.toLowerCase();
    const raw =
      lang && hljs.getLanguage(lang)
        ? hljs.highlight(code, { language: lang }).value
        : this.escapeHtml(code);
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: ['span'],
      ALLOWED_ATTR: ['class'],
    });
  }

  private inferC4Target(mermaidBody: string, docPath: string): C4LevelId {
    const body = mermaidBody.toLowerCase();
    if (body.includes('c4context') || docPath.includes('c4-1')) return 'l1-context';
    if (body.includes('c4container') || docPath.includes('c4-2')) return 'l2-container';
    if (body.includes('angular') || body.includes('clean shop web')) return 'l3-angular';
    if (body.includes('statediagram') || body.includes('sequencediagram') || docPath.includes('flows')) {
      return 'l4-fsm-saga';
    }
    return 'l3-nestjs';
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
