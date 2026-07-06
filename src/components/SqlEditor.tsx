/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Play, Sparkles, Trash2, History, ChevronRight, Info, CornerDownRight } from 'lucide-react';

interface SqlEditorProps {
  initialValue: string;
  onExecute: (query: string) => void;
  history: string[];
  onClearHistory: () => void;
  placeholder?: string;
}

const COMMON_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'COUNT(*)', 'AVG()', 'SUM()'
];

export default function SqlEditor({
  initialValue,
  onExecute,
  history,
  onClearHistory,
  placeholder = 'Escreva sua consulta SQL aqui...'
}: SqlEditorProps) {
  const [query, setQuery] = useState(initialValue);
  const [showHistory, setShowHistory] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  // Dynamic line numbers count
  const lineCount = query.split('\n').length;
  const lineNumbers = Array.from({ length: Math.max(lineCount, 6) }, (_, i) => i + 1);

  // Insert a SQL keyword at the exact cursor position
  const handleInsertKeyword = (keyword: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    const before = text.substring(0, start);
    const after = text.substring(end, text.length);

    // Add spacing where appropriate
    const insertText = `${before.endsWith(' ') || before === '' ? '' : ' '}${keyword}${after.startsWith(' ') || after === '' ? '' : ' '}`;
    
    setQuery(before + insertText + after);

    // Refocus and place cursor after inserted text
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + insertText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 50);
  };

  // Capitalize SQL keywords and nicely indent
  const handleFormat = () => {
    if (!query.trim()) return;

    const formatted = query
      .replace(/\s+/g, ' ') // Collapse multiple spaces
      .trim()
      // Capitalize standard keywords
      .replace(/\b(select|insert|update|delete|create|table|from|where|join|on|group|order|by|limit|having|and|or|inner|left|outer|as|values|into|null|not|is|like|in)\b/gi, (m) => m.toUpperCase())
      // Add newline before main blocks
      .replace(/\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/g, '$1')
      .replace(/\s\b(FROM)\b/g, '\nFROM')
      .replace(/\s\b(WHERE)\b/g, '\nWHERE')
      .replace(/\s\b(JOIN|INNER JOIN|LEFT JOIN)\b/g, '\n$1')
      .replace(/\s\b(GROUP BY|ORDER BY|LIMIT|HAVING)\b/g, '\n$1')
      .replace(/\s\b(AND|OR)\b/g, '\n  $1');

    setQuery(formatted);
  };

  const handleRun = () => {
    if (query.trim()) {
      onExecute(query);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Cmd+Enter or Ctrl+Enter to execute
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  return (
    <div id="sql-editor-panel" className="flex flex-col h-full bg-zinc-950 border border-zinc-900 rounded-xl overflow-hidden shadow-2xl">
      {/* Tab Header / Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/60 border-b border-zinc-900">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
          <span className="text-xs font-semibold tracking-wider uppercase text-zinc-200 font-mono">
            Editor SQL REPL
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            id="format-query-btn"
            onClick={handleFormat}
            disabled={!query.trim()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 disabled:opacity-45 disabled:hover:text-zinc-400 transition-all rounded-md bg-zinc-900 hover:bg-zinc-850 border border-zinc-800/60"
            title="Formata e indenta a query automaticamente"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            Formatar
          </button>
          <button
            id="clear-query-btn"
            onClick={() => setQuery('')}
            disabled={!query}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-400 hover:text-rose-400 disabled:opacity-45 disabled:hover:text-zinc-400 transition-all rounded-md bg-zinc-900 hover:bg-zinc-850 border border-zinc-800/60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpar
          </button>
          <button
            id="toggle-history-btn"
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all border ${
              showHistory
                ? 'bg-teal-950/40 text-teal-400 border-teal-900'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border-zinc-800/60'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Histórico ({history.length})
          </button>
        </div>
      </div>

      {/* SQL Keywords Auto-helper bar */}
      <div className="flex items-center gap-1.5 px-4 py-2 bg-zinc-900/30 border-b border-zinc-900 overflow-x-auto scrollbar-none shrink-0 select-none">
        <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase shrink-0 mr-1.5">Sugestões:</span>
        {COMMON_KEYWORDS.map((kw) => (
          <button
            key={kw}
            onClick={() => handleInsertKeyword(kw)}
            className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-zinc-900 hover:bg-zinc-800 text-teal-400 hover:text-teal-300 border border-zinc-800 rounded transition-colors shrink-0"
          >
            {kw}
          </button>
        ))}
      </div>

      {/* Core Editor Workspace */}
      <div className="flex-1 flex relative overflow-hidden min-h-[180px]">
        {/* Line Numbers column */}
        <div className="w-10 bg-zinc-950/80 border-r border-zinc-900/60 py-4 select-none flex flex-col items-center text-right pr-2">
          {lineNumbers.map((num) => (
            <div key={num} className="font-mono text-[11px] text-zinc-600 leading-6 h-6 pr-0.5">
              {num}
            </div>
          ))}
        </div>

        {/* Text Area */}
        <textarea
          id="sql-repl-textarea"
          ref={textareaRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          spellCheck={false}
          className="flex-1 bg-zinc-950 text-zinc-200 p-4 font-mono text-sm leading-6 resize-none focus:outline-none focus:ring-0 selection:bg-teal-500/25 h-full overflow-y-auto"
        />

        {/* History Overlay Drawer */}
        {showHistory && (
          <div className="absolute inset-0 bg-zinc-950/95 border-l border-zinc-900 z-20 flex flex-col animate-fade-in">
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/40 border-b border-zinc-900">
              <span className="text-xs font-mono font-bold text-zinc-400 uppercase">Consultas Recentes</span>
              <div className="flex gap-2">
                {history.length > 0 && (
                  <button
                    onClick={onClearHistory}
                    className="text-[10px] font-mono text-rose-400 hover:underline"
                  >
                    Limpar Tudo
                  </button>
                )}
                <button
                  onClick={() => setShowHistory(false)}
                  className="text-xs font-mono text-zinc-500 hover:text-zinc-300"
                >
                  Fechar
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {history.length === 0 ? (
                <div className="text-center text-zinc-600 text-xs py-12 font-mono">
                  Histórico vazio. Suas consultas executadas com sucesso aparecerão aqui!
                </div>
              ) : (
                history.map((histQuery, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setQuery(histQuery);
                      setShowHistory(false);
                    }}
                    className="w-full text-left p-2.5 rounded hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all flex items-start gap-2.5 group font-mono text-xs leading-5"
                  >
                    <CornerDownRight className="w-3.5 h-3.5 text-teal-500 mt-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <pre className="text-zinc-300 group-hover:text-teal-400 whitespace-pre-wrap break-all flex-1 font-mono">
                      {histQuery}
                    </pre>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Editor Footer / Run controller */}
      <div className="px-4 py-3 bg-zinc-900/40 border-t border-zinc-900 flex items-center justify-between shrink-0">
        <div className="text-[11px] text-zinc-500 font-mono hidden sm:flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">Enter</kbd> para rodar
        </div>
        <button
          id="execute-query-btn"
          onClick={handleRun}
          disabled={!query.trim()}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold tracking-wider uppercase text-zinc-950 bg-teal-400 hover:bg-teal-300 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed rounded-lg shadow-lg hover:shadow-teal-500/10 transition-all"
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          Executar Consulta (REPL)
        </button>
      </div>
    </div>
  );
}
