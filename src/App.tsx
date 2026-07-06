/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Database, 
  GraduationCap, 
  ShoppingBag, 
  BookOpen, 
  Layers, 
  Sparkles, 
  History, 
  Code, 
  Award, 
  BookOpenCheck,
  CheckCircle2
} from 'lucide-react';
import { TableMeta, QueryResult, TableColumn, ForeignKey, DatabaseTemplate } from './types';
import { DATABASE_TEMPLATES, SQL_CHEATSHEET } from './data';
import TableVisualizer from './components/TableVisualizer';
import SqlEditor from './components/SqlEditor';
import QueryResults from './components/QueryResults';

export default function App() {
  const [sqlLoaded, setSqlLoaded] = useState(false);
  const [sqlInstance, setSqlInstance] = useState<any>(null);
  const [db, setDb] = useState<any>(null);

  // Active state
  const [selectedTemplate, setSelectedTemplate] = useState<DatabaseTemplate>(DATABASE_TEMPLATES[0]);
  const [editorValue, setEditorValue] = useState<string>('');
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [tables, setTables] = useState<TableMeta[]>([]);
  const [queryRunning, setQueryRunning] = useState<boolean>(false);

  // Persistent user state
  const [history, setHistory] = useState<string[]>([]);
  const [showCheatsheet, setShowCheatsheet] = useState<boolean>(false);

  // Resizable layout state
  const [isLargeScreen, setIsLargeScreen] = useState<boolean>(true);
  const [leftWidth, setLeftWidth] = useState<number>(40); // percentage for left column
  const [rightTopHeight, setRightTopHeight] = useState<number>(60); // percentage height for SQL editor

  const containerRef = React.useRef<HTMLDivElement>(null);
  const rightColRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const handleHorizontalMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const deltaX = moveEvent.clientX - startX;
      const deltaPercent = (deltaX / rect.width) * 100;
      const newWidth = Math.max(25, Math.min(75, startWidth + deltaPercent));
      setLeftWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleRightVerticalMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = rightTopHeight;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!rightColRef.current) return;
      const rect = rightColRef.current.getBoundingClientRect();
      const deltaY = moveEvent.clientY - startY;
      const deltaPercent = (deltaY / rect.height) * 100;
      const newHeight = Math.max(20, Math.min(80, startHeight + deltaPercent));
      setRightTopHeight(newHeight);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Load sql.js dynamically from CDN
  useEffect(() => {
    // Check if script is already present
    if ((window as any).initSqlJs) {
      initializeSqlEngine();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/sql.js@1.8.0/dist/sql-wasm.js';
    script.async = true;
    script.onload = () => {
      initializeSqlEngine();
    };
    script.onerror = () => {
      console.error("Failed to load sql-wasm.js from CDN");
    };
    document.body.appendChild(script);

    return () => {
      // Keep script cached if possible or cleanup
    };
  }, []);

  const initializeSqlEngine = () => {
    const initSqlJs = (window as any).initSqlJs;
    if (initSqlJs) {
      initSqlJs({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/sql.js@1.8.0/dist/${file}`
      }).then((SQL: any) => {
        setSqlInstance(SQL);
        setSqlLoaded(true);
        
        // Initial state loading
        loadSavedProgress();
        loadTemplateDatabase(DATABASE_TEMPLATES[0], SQL);
      }).catch((err: any) => {
        console.error("WASM SQLite Init Error: ", err);
      });
    }
  };

  const loadSavedProgress = () => {
    try {
      const savedHistory = localStorage.getItem('sql_repl_history');
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error("Failed to load localStorage data: ", e);
    }
  };

  const loadTemplateDatabase = (template: DatabaseTemplate, SQL: any = sqlInstance) => {
    if (!SQL) return;
    try {
      setQueryRunning(true);
      // Close previous database connection to release memory if existing
      if (db) {
        try { db.close(); } catch (e) {}
      }

      const newDb = new SQL.Database();
      newDb.run(template.initialSql);
      
      setDb(newDb);
      setSelectedTemplate(template);
      setQueryResult(null);

      // Populate template query
      let initialQuery = '-- Escreva seus comandos livres aqui!\nSELECT * FROM sqlite_master;';
      if (template.id === 'escola') {
        initialQuery = '-- Bem-vindo ao banco Escola!\n-- Veja alguns registros de alunos:\nSELECT * FROM alunos LIMIT 5;';
      } else if (template.id === 'ecommerce') {
        initialQuery = '-- Bem-vindo ao banco E-Commerce!\n-- Veja alguns produtos em destaque:\nSELECT * FROM produtos LIMIT 5;';
      } else if (template.id === 'biblioteca') {
        initialQuery = '-- Bem-vindo ao banco Biblioteca!\n-- Veja os livros cadastrados:\nSELECT * FROM livros LIMIT 5;';
      }
      setEditorValue(initialQuery);

      // Query table schemas
      refreshDatabaseSchema(newDb);
      setQueryRunning(false);
    } catch (err: any) {
      console.error("Seeding error:", err);
      setQueryRunning(false);
      setQueryResult({
        columns: [],
        values: [],
        rowsAffected: 0,
        executionTimeMs: 0,
        query: '',
        error: `Erro ao semear o banco: ${err.message}`
      });
    }
  };

  const refreshDatabaseSchema = (activeDb: any) => {
    if (!activeDb) return;
    try {
      // Get all non-internal tables
      const tablesListResult = activeDb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';");
      if (tablesListResult.length === 0) {
        setTables([]);
        return;
      }

      const tableNames = tablesListResult[0].values.map((row: any[]) => row[0] as string);
      const parsedTables: TableMeta[] = [];

      tableNames.forEach((tableName) => {
        // 1. Columns schema
        const colsResult = activeDb.exec(`PRAGMA table_info("${tableName}");`);
        const columns: TableColumn[] = [];
        if (colsResult.length > 0) {
          colsResult[0].values.forEach((row: any[]) => {
            columns.push({
              cid: row[0],
              name: row[1],
              type: row[2],
              notnull: row[3] === 1,
              dflt_value: row[4],
              pk: row[5] === 1
            });
          });
        }

        // 2. Foreign Key references
        const fkResult = activeDb.exec(`PRAGMA foreign_key_list("${tableName}");`);
        const foreignKeys: ForeignKey[] = [];
        if (fkResult.length > 0) {
          fkResult[0].values.forEach((row: any[]) => {
            foreignKeys.push({
              id: row[0],
              seq: row[1],
              table: row[2],
              from: row[3],
              to: row[4]
            });
          });
        }

        // 3. Row count
        let rowCount = 0;
        try {
          const countResult = activeDb.exec(`SELECT COUNT(*) FROM "${tableName}";`);
          if (countResult.length > 0) {
            rowCount = countResult[0].values[0][0];
          }
        } catch (e) {}

        parsedTables.push({
          name: tableName,
          columns,
          foreignKeys,
          rowCount
        });
      });

      setTables(parsedTables);
    } catch (e) {
      console.error("Error reading database schemas: ", e);
    }
  };

  const executeQuery = (sql: string) => {
    if (!db) return;
    setQueryRunning(true);
    const start = performance.now();

    try {
      // Execute query inside sql.js
      const resultObjects = db.exec(sql);
      const duration = Math.round(performance.now() - start);
      const modifiedRows = db.getRowsModified();

      let finalResult: QueryResult;

      if (resultObjects.length > 0) {
        // SELECT query
        const lastResult = resultObjects[resultObjects.length - 1];
        finalResult = {
          columns: lastResult.columns,
          values: lastResult.values,
          rowsAffected: modifiedRows,
          executionTimeMs: duration,
          query: sql
        };
      } else {
        // CREATE, INSERT, UPDATE, DELETE returning empty list
        finalResult = {
          columns: [],
          values: [],
          rowsAffected: modifiedRows,
          executionTimeMs: duration,
          query: sql
        };
      }

      setQueryResult(finalResult);

      // Add to query history (limit to 20 elements)
      setHistory(prev => {
        const updated = [sql, ...prev.filter(q => q !== sql)].slice(0, 20);
        localStorage.setItem('sql_repl_history', JSON.stringify(updated));
        return updated;
      });

      // Update schema
      refreshDatabaseSchema(db);

      setQueryRunning(false);
    } catch (err: any) {
      const duration = Math.round(performance.now() - start);
      setQueryRunning(false);
      setQueryResult({
        columns: [],
        values: [],
        rowsAffected: 0,
        executionTimeMs: duration,
        query: sql,
        error: err.message || String(err)
      });
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('sql_repl_history');
  };

  // Get current template icon component
  const getTemplateIcon = (iconName: string) => {
    switch (iconName) {
      case 'GraduationCap': return <GraduationCap className="w-5 h-5 text-teal-400" />;
      case 'ShoppingBag': return <ShoppingBag className="w-5 h-5 text-amber-400" />;
      case 'BookOpen': return <BookOpen className="w-5 h-5 text-indigo-400" />;
      default: return <Database className="w-5 h-5 text-zinc-400" />;
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans select-text lg:overflow-hidden">
      {/* Top Banner Loader */}
      {!sqlLoaded && (
        <div className="absolute inset-0 bg-zinc-950 z-50 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 rounded-full border-4 border-teal-500/10 border-t-teal-400 animate-spin mb-4" />
          <h2 className="text-lg font-mono font-bold text-zinc-200">Inicializando SQLite WASM</h2>
          <p className="text-xs text-zinc-500 mt-2 max-w-sm leading-5">
            Carregando o motor SQLite e configurando os bancos de estudo em memória. Aguarde um instante...
          </p>
        </div>
      )}

      {/* Main Header HUD */}
      <header className="px-6 py-3 bg-zinc-900/40 border-b border-zinc-900 flex flex-col md:flex-row md:items-center justify-between gap-4 select-none shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 shadow-inner shrink-0">
            <Database className="w-4 h-4 text-teal-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-bold font-mono tracking-tight text-zinc-100 flex items-center gap-2">
              SQLite SQL REPL <span className="text-[10px] bg-teal-950 text-teal-400 px-2 py-0.5 rounded-full border border-teal-900/50">Estudo</span>
            </h1>
            <p className="text-[10px] text-zinc-500 mt-0.5">Pratique SQL interativamente no seu navegador</p>
          </div>
        </div>

        {/* Database Selector merged inside Header to save space */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider hidden xl:inline">Banco Ativo:</span>
          <div id="templates-selector" className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-900">
            {DATABASE_TEMPLATES.map((tmpl) => {
              const isSelected = selectedTemplate.id === tmpl.id;
              // Clean short names
              const shortName = tmpl.name.split(' (')[0].replace('Biblioteca Pública', 'Biblioteca');
              return (
                <button
                  id={`template-tab-${tmpl.id}`}
                  key={tmpl.id}
                  onClick={() => loadTemplateDatabase(tmpl)}
                  title={`${tmpl.name}: ${tmpl.description}`}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md font-medium transition-all shrink-0 border cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 border-teal-500/30 text-teal-400 shadow-md font-semibold'
                      : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40'
                  }`}
                >
                  {getTemplateIcon(tmpl.icon)}
                  <span className="hidden sm:inline">{shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Cheatsheet Trigger */}
        <button
          id="toggle-cheatsheet-btn"
          onClick={() => setShowCheatsheet(!showCheatsheet)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-all shrink-0 ${
            showCheatsheet
              ? 'bg-amber-950/40 border-amber-900 text-amber-400 shadow-lg'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Comandos SQL
        </button>
      </header>

      {/* Core Studio Dashboard Layout with Resizable Panels */}
      <main 
        ref={containerRef}
        className="flex-1 p-6 flex flex-col lg:flex-row gap-0 min-h-0 overflow-y-auto lg:overflow-hidden select-none"
      >
        {/* LEFT COLUMN: Table Schema / ERD */}
        <div 
          style={isLargeScreen ? { width: `${leftWidth}%` } : undefined}
          className="flex flex-col min-h-0 h-full shrink-0 select-text"
        >
          <div className="flex-1 flex flex-col overflow-hidden">
            <TableVisualizer tables={tables} />
          </div>
        </div>

        {/* Horizontal Column Splitter */}
        {isLargeScreen && (
          <div 
            onMouseDown={handleHorizontalMouseDown}
            className="w-4 hover:w-4 bg-transparent hover:bg-teal-500/10 active:bg-teal-500/25 cursor-col-resize transition-all self-stretch h-full flex items-center justify-center shrink-0 relative z-10"
            title="Arraste para redimensionar horizontalmente"
          >
            <div className="w-0.5 h-16 bg-zinc-800 rounded-full hover:bg-teal-500/50" />
          </div>
        )}

        {/* RIGHT COLUMN: Code Editor REPL & Tabular outputs */}
        <div 
          ref={rightColRef}
          style={isLargeScreen ? { width: `calc(${100 - leftWidth}% - ${isLargeScreen ? '16px' : '0px'})` } : undefined}
          className="flex flex-col min-h-0 h-full flex-1 select-text"
        >
          {/* Top Panel: REPL SQL Editor */}
          <div 
            style={isLargeScreen ? { height: `calc(${rightTopHeight}% - 4px)` } : undefined}
            className="min-h-[200px] flex flex-col overflow-hidden"
          >
            <SqlEditor
              initialValue={editorValue}
              onExecute={executeQuery}
              history={history}
              onClearHistory={handleClearHistory}
            />
          </div>

          {/* Right Column Vertical Splitter */}
          {isLargeScreen && (
            <div 
              onMouseDown={handleRightVerticalMouseDown}
              className="h-2 hover:h-2 bg-transparent hover:bg-teal-500/20 active:bg-teal-500/40 cursor-row-resize transition-all w-full flex items-center justify-center shrink-0"
              title="Arraste para redimensionar verticalmente"
            >
              <div className="h-0.5 w-12 bg-zinc-800 rounded-full hover:bg-teal-500/50" />
            </div>
          )}

          {/* Bottom Panel: Execution Output Console */}
          <div 
            style={isLargeScreen ? { height: `calc(${100 - rightTopHeight}% - 4px)` } : undefined}
            className="min-h-[140px] flex flex-col overflow-hidden animate-fade-in"
          >
            <QueryResults result={queryResult} loading={queryRunning} />
          </div>
        </div>
      </main>

      {/* Floating Cheatsheet Overlay Modal */}
      {showCheatsheet && (
        <div id="cheatsheet-backdrop" className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm z-40 flex justify-end animate-fade-in select-none">
          <div id="cheatsheet-drawer" className="w-full max-w-md bg-zinc-900 border-l border-zinc-800 h-full p-6 shadow-2xl overflow-y-auto flex flex-col animate-slide-in select-text">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-6">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-mono font-bold text-zinc-100 uppercase tracking-wider">Comandos SQL</h3>
              </div>
              <button
                id="close-cheatsheet-btn"
                onClick={() => setShowCheatsheet(false)}
                className="text-xs font-mono text-zinc-500 hover:text-zinc-300 bg-zinc-950 px-2 py-1 rounded border border-zinc-850 cursor-pointer"
              >
                Ocultar [Esc]
              </button>
            </div>

            <div className="space-y-6 flex-1">
              {SQL_CHEATSHEET.map((group, i) => (
                <div key={i} className="space-y-3">
                  <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">{group.category}</h4>
                  <div className="space-y-2">
                    {group.commands.map((cmd, cIdx) => (
                      <div key={cIdx} className="p-3 rounded-lg bg-zinc-950 border border-zinc-850 space-y-1.5">
                        <code className="text-xs font-mono text-teal-400 font-semibold block select-all whitespace-pre-wrap leading-5">{cmd.sql}</code>
                        <p className="text-[11px] text-zinc-500 leading-4">{cmd.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-4 border-t border-zinc-800 text-[10px] text-zinc-500 font-mono text-center">
              Dica: Você pode copiar e rodar qualquer consulta acima diretamente no editor!
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
