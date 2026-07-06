/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileSpreadsheet, AlertCircle, CheckCircle2, Search, Copy, Check } from 'lucide-react';
import { QueryResult } from '../types';

interface QueryResultsProps {
  result: QueryResult | null;
  loading: boolean;
}

export default function QueryResults({ result, loading }: QueryResultsProps) {
  const [filterText, setFilterText] = useState('');
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div id="results-loader" className="flex flex-col items-center justify-center py-8 bg-zinc-950 border border-zinc-900 rounded-xl h-full w-full flex-1 min-h-[160px]">
        <div className="w-8 h-8 rounded-full border-2 border-teal-500/20 border-t-teal-400 animate-spin mb-3" />
        <span className="text-xs font-mono text-zinc-400">Processando consulta SQL...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div id="results-empty" className="flex flex-col items-center justify-center py-8 bg-zinc-950 border border-zinc-900 rounded-xl h-full w-full flex-1 min-h-[160px] text-zinc-500">
        <FileSpreadsheet className="w-8 h-8 stroke-[1.2] text-zinc-600 mb-2" />
        <span className="text-xs font-mono">Nenhum resultado para exibir</span>
        <span className="text-[10px] text-zinc-600 mt-1">Execute uma consulta acima para visualizar os dados retornados.</span>
      </div>
    );
  }

  // Handle SQL execution error
  if (result.error) {
    return (
      <div id="results-error" className="bg-zinc-950 border border-rose-950/40 rounded-xl p-5 shadow-lg animate-fade-in h-full w-full flex-1 min-h-[160px] flex flex-col justify-center">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-rose-400 font-mono">Erro de Execução SQL</h4>
            <p className="mt-1.5 text-xs font-mono text-rose-300 leading-5 bg-rose-950/20 p-3 rounded-lg border border-rose-900/30 whitespace-pre-wrap break-all">
              {result.error}
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono">
              <span>Dica: Verifique se as tabelas e colunas citadas existem e se a sintaxe está correta.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isSelectQuery = result.columns && result.columns.length > 0;

  // Handle non-SELECT success queries (CREATE, INSERT, UPDATE, DELETE)
  if (!isSelectQuery) {
    return (
      <div id="results-success-mutation" className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 shadow-lg animate-fade-in h-full w-full flex-1 min-h-[160px] flex flex-col justify-center">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-zinc-200 font-mono">Consulta Executada com Sucesso</h4>
            <div className="mt-1 flex items-center gap-4 text-xs font-mono text-zinc-400">
              <span>Linhas afetadas: <strong className="text-emerald-400">{result.rowsAffected}</strong></span>
              <span className="text-zinc-600">|</span>
              <span>Tempo: <strong className="text-zinc-300">{result.executionTimeMs}ms</strong></span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Local filter for SELECT rows
  const filteredRows = result.values.filter((row) =>
    row.some((val) =>
      String(val ?? '')
        .toLowerCase()
        .includes(filterText.toLowerCase())
    )
  );

  // Copy rows to clipboard as JSON format
  const handleCopyJson = () => {
    try {
      const dataObjects = result.values.map(row => {
        const obj: Record<string, any> = {};
        result.columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
      navigator.clipboard.writeText(JSON.stringify(dataObjects, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Could not copy text: ', err);
    }
  };

  return (
    <div id="results-success-select" className="bg-zinc-950 border border-zinc-900 rounded-xl shadow-2xl overflow-hidden flex flex-col h-full w-full flex-1 animate-fade-in">
      {/* Table Subheader stats & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-zinc-900/40 border-b border-zinc-900">
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-zinc-400">
            Registros: <strong className="text-teal-400">{filteredRows.length}</strong>
            {filteredRows.length !== result.values.length && (
              <span className="text-zinc-500"> (de {result.values.length})</span>
            )}
          </span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-400">
            Latência: <strong className="text-zinc-300">{result.executionTimeMs}ms</strong>
          </span>
        </div>

        {/* Local Search and Actions */}
        <div className="flex items-center gap-2">
          {/* Quick filter */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="results-search-input"
              type="text"
              placeholder="Filtrar resultados..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 rounded-lg pl-8 pr-3 py-1.5 w-full sm:w-44 focus:outline-none focus:border-teal-500/50 font-sans"
            />
          </div>

          {/* Copy button */}
          <button
            id="results-copy-btn"
            onClick={handleCopyJson}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-lg transition-colors"
            title="Copiar resultado como JSON"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-mono text-[11px] text-emerald-400">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="font-mono text-[11px]">JSON</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid Content */}
      <div className="overflow-x-auto overflow-y-auto flex-1 min-h-0">
        {filteredRows.length === 0 ? (
          <div className="text-center py-12 text-zinc-600 text-xs font-mono">
            Nenhum registro corresponde ao filtro informado.
          </div>
        ) : (
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="bg-zinc-900/60 border-b border-zinc-900">
                {result.columns.map((col) => (
                  <th
                    key={col}
                    className="p-3 font-semibold text-zinc-400 text-[11px] uppercase tracking-wider select-none"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {filteredRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-zinc-900/30 transition-colors">
                  {row.map((val, colIdx) => (
                    <td
                      key={colIdx}
                      className="p-3 text-zinc-300 break-words whitespace-normal"
                    >
                      {val === null ? (
                        <span className="text-zinc-600 italic text-[11px]">NULL</span>
                      ) : typeof val === 'boolean' ? (
                        String(val).toUpperCase()
                      ) : (
                        String(val)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
