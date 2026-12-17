import { useMemo } from 'react';

type Props = {
  code: string;
  language: string;
  runToken: number;
};

const esc = (s: string) => s.replace(/<\/script>/gi, '<\\/script>');

function jsShell(bodyCode: string, dark = true) {
  return `<!DOCTYPE html><html><head><style>
    body { font-family: 'JetBrains Mono', monospace; background: ${dark ? '#0f172a' : '#ffffff'}; color: ${dark ? '#e2e8f0' : '#0f172a'}; padding: 14px; margin: 0; }
    .out { white-space: pre-wrap; font-size: 13px; line-height: 1.6; }
    .err { color: #fda4af; }
  </style></head><body><div class="out" id="out"></div>
  <script>
    (function () {
      var out = document.getElementById('out');
      console.log = function () {
        var parts = Array.prototype.map.call(arguments, function (a) {
          try { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); }
          catch (e) { return String(a); }
        });
        var line = document.createElement('div');
        line.textContent = parts.join(' ');
        out.appendChild(line);
      };
      window.onerror = function (msg) {
        var line = document.createElement('div');
        line.className = 'err';
        line.textContent = 'Error: ' + msg;
        out.appendChild(line);
      };
    })();
  <\/script>
  <script>
  try {
    ${esc(bodyCode)}
  } catch (e) {
    var o = document.getElementById('out');
    o.innerHTML += '<div class="err">' + e.message + '</div>';
  }
  <\/script>
  </body></html>`;
}

function jsxShell(code: string) {
  return `<!DOCTYPE html><html><head><style>body { margin: 0; background: #ffffff; }</style></head><body>
  <div id="root"></div>
  <script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"><\/script>
  <script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"><\/script>
  <script src="https://unpkg.com/@babel/standalone@7.24.7/babel.min.js"><\/script>
  <script type="text/babel" data-presets="react">
    const { useState, useEffect, useRef, useMemo, useCallback } = React;
    ${esc(code)}
  <\/script>
  </body></html>`;
}

function sqlShell(code: string) {
  return `<!DOCTYPE html><html><head><style>
    body { font-family: 'JetBrains Mono', monospace; background: #0f172a; color: #a5f3fc; padding: 14px; margin: 0; font-size: 13px; line-height: 1.7; }
    h4 { color: #67e8f9; margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
  </style></head><body>
  <h4>Query submitted</h4>
  <pre style="white-space: pre-wrap; margin: 0;">${esc(code)}</pre>
  </body></html>`;
}

// Renders student code inside a sandboxed iframe. Bump `runToken` to re-execute.
export function Preview({ code, language, runToken }: Props) {
  const doc = useMemo(() => {
    if (language === 'html') return code;
    if (language === 'javascript') return jsShell(code);
    if (language === 'jsx') return jsxShell(code);
    if (language === 'sql') return sqlShell(code);
    return '<html><body></body></html>';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, language, runToken]);

  return (
    <iframe
      title="Code preview"
      sandbox="allow-scripts"
      srcDoc={doc}
      className="h-full w-full border-0 bg-white"
    />
  );
}
