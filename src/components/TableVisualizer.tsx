/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Database, Key, Link2, Minimize2, Maximize2, Layers, Grid } from 'lucide-react';
import { TableMeta, TablePosition } from '../types';

interface TableVisualizerProps {
  tables: TableMeta[];
}

export default function TableVisualizer({ tables }: TableVisualizerProps) {
  const [viewMode, setViewMode] = useState<'diagram' | 'list'>('diagram');
  const [positions, setPositions] = useState<Record<string, TablePosition>>({});
  const [draggingTable, setDraggingTable] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [activeTable, setActiveTable] = useState<string | null>(null);

  // Relationship cardinalities state persisted in localStorage
  const [cardinalities, setCardinalities] = useState<Record<string, '1-1' | '1-n' | 'n-1' | 'n-n'>>(() => {
    try {
      const saved = localStorage.getItem('sql_repl_erd_cardinalities');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeRelationMenu, setActiveRelationMenu] = useState<{
    relKey: string;
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelectCardinality = (relKey: string, card: '1-1' | '1-n' | 'n-1' | 'n-n') => {
    const updated = { ...cardinalities, [relKey]: card };
    setCardinalities(updated);
    try {
      localStorage.setItem('sql_repl_erd_cardinalities', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    setActiveRelationMenu(null);
  };

  // Initialize table positions in a grid
  useEffect(() => {
    const newPositions: Record<string, TablePosition> = {};
    tables.forEach((table, index) => {
      // Grid positioning
      const cols = Math.min(3, Math.ceil(Math.sqrt(tables.length)));
      const colIndex = index % cols;
      const rowIndex = Math.floor(index / cols);
      
      newPositions[table.name] = {
        x: 40 + colIndex * 260,
        y: 40 + rowIndex * 240,
      };
    });
    setPositions(newPositions);
  }, [tables.length, tables]);

  const handleMouseDown = (tableName: string, e: React.MouseEvent) => {
    if (viewMode !== 'diagram') return;
    e.preventDefault();
    const pos = positions[tableName] || { x: 0, y: 0 };
    setDraggingTable(tableName);
    setDragOffset({
      x: e.clientX - pos.x,
      y: e.clientY - pos.y,
    });
    setActiveTable(tableName);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingTable) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    let newX = e.clientX - dragOffset.x;
    let newY = e.clientY - dragOffset.y;

    // Bounds check within canvas
    newX = Math.max(10, Math.min(newX, 1000));
    newY = Math.max(10, Math.min(newY, 1000));

    setPositions((prev) => ({
      ...prev,
      [draggingTable]: { x: newX, y: newY },
    }));
  };

  const handleMouseUp = () => {
    setDraggingTable(null);
  };

  // Render SVG connector paths and interactive badges for Foreign Keys
  const getRelationsData = () => {
    const paths: React.JSX.Element[] = [];
    const badges: React.JSX.Element[] = [];

    tables.forEach((sourceTable) => {
      sourceTable.foreignKeys.forEach((fk, idx) => {
        const targetTable = tables.find(t => t.name.toLowerCase() === fk.table.toLowerCase());
        if (!targetTable) return;

        const pSource = positions[sourceTable.name] || { x: 0, y: 0 };
        const pTarget = positions[targetTable.name] || { x: 0, y: 0 };

        // Dimensions of our cards (w: 220, h: variable but approx 180)
        const w = 220;
        const sourceCenterY = pSource.y + 60;
        const targetCenterY = pTarget.y + 60;

        let x1 = 0;
        let x2 = 0;

        // Smart snap to closest side
        if (pSource.x + w < pTarget.x) {
          // Source is to the left of Target
          x1 = pSource.x + w;
          x2 = pTarget.x;
        } else if (pTarget.x + w < pSource.x) {
          // Source is to the right of Target
          x1 = pSource.x;
          x2 = pTarget.x + w;
        } else {
          // Vertically aligned, connect closest horizontal sides
          x1 = pSource.x + w / 2;
          x2 = pTarget.x + w / 2;
        }

        const y1 = sourceCenterY;
        const y2 = targetCenterY;

        // Draw elegant Bezier curves
        const dx = Math.abs(x2 - x1) * 0.5 || 50;
        let d = '';
        let cx1 = x1;
        let cy1 = y1;
        let cx2 = x2;
        let cy2 = y2;

        if (x1 === x2) {
          // Vertical layout connection curve
          const dy = Math.abs(y2 - y1) * 0.5;
          d = `M ${x1} ${y1} C ${x1 + 60} ${y1 + dy}, ${x2 + 60} ${y2 - dy}, ${x2} ${y2}`;
          cx1 = x1 + 60;
          cy1 = y1 + dy;
          cx2 = x2 + 60;
          cy2 = y2 - dy;
        } else {
          // Horizontal layout curve
          d = `M ${x1} ${y1} C ${x1 + (x1 < x2 ? dx : -dx)} ${y1}, ${x2 + (x1 < x2 ? -dx : dx)} ${y2}, ${x2} ${y2}`;
          cx1 = x1 + (x1 < x2 ? dx : -dx);
          cy1 = y1;
          cx2 = x2 + (x1 < x2 ? -dx : dx);
          cy2 = y2;
        }

        // Midpoint on Bezier curve (t = 0.5)
        const mx = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
        const my = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

        const pathId = `${sourceTable.name}-${fk.from}-${fk.table}-${idx}`;
        const relKey = `${sourceTable.name}:${fk.from}->${fk.table}`;
        const isActive = activeTable === sourceTable.name || activeTable === targetTable.name;
        const cardinality = cardinalities[relKey] || '1-n';

        paths.push(
          <g key={pathId}>
            {/* Background glowing line */}
            <path
              d={d}
              fill="none"
              stroke={isActive ? 'rgba(20, 184, 166, 0.25)' : 'rgba(113, 113, 122, 0.1)'}
              strokeWidth={isActive ? 6 : 3}
              className="transition-all duration-300"
            />
            {/* Foreground line */}
            <path
              d={d}
              fill="none"
              stroke={isActive ? '#14b8a6' : '#52525b'}
              strokeWidth={isActive ? 2 : 1.5}
              strokeDasharray={isActive ? 'none' : '4,4'}
              className="transition-all duration-300"
            />
            {/* Thick invisible path for easy clicking */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={14}
              className="cursor-pointer pointer-events-auto"
              style={{ pointerEvents: 'auto' }}
              onClick={(e) => {
                e.stopPropagation();
                setActiveRelationMenu({
                  relKey,
                  x: mx,
                  y: my,
                });
              }}
            />
            {/* Interactive arrow/dot at target */}
            <circle
              cx={x2}
              cy={y2}
              r={isActive ? 4 : 3}
              fill={isActive ? '#14b8a6' : '#71717a'}
            />
          </g>
        );

        badges.push(
          <div
            id={`relation-badge-${relKey}`}
            key={`badge-${relKey}`}
            style={{
              position: 'absolute',
              left: `${mx}px`,
              top: `${my}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`z-20 px-2.5 py-0.5 rounded-full shadow-lg border cursor-pointer font-mono text-[9px] font-bold transition-all flex items-center gap-1 hover:scale-105 active:scale-95 select-none ${
              isActive
                ? 'bg-teal-950/95 hover:bg-teal-900 border-teal-500/50 text-teal-300'
                : 'bg-zinc-900/90 hover:bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setActiveRelationMenu({
                relKey,
                x: mx,
                y: my,
              });
            }}
          >
            <span>{cardinality.toUpperCase()}</span>
          </div>
        );
      });
    });

    return { paths, badges };
  };

  if (tables.length === 0) {
    return (
      <div id="no-tables-view" className="flex flex-col items-center justify-center h-full text-zinc-500 py-12 px-6">
        <Database className="w-12 h-12 stroke-[1.5] mb-4 text-zinc-600 animate-pulse" />
        <p className="text-sm text-center font-sans">Nenhuma tabela criada no banco de dados.</p>
        <p className="text-xs text-center mt-1 text-zinc-600 font-sans max-w-xs">
          Escreva um comando <code className="text-teal-500 bg-zinc-900 px-1 py-0.5 rounded">CREATE TABLE</code> no editor ao lado e execute para ver a estrutura nascer!
        </p>
      </div>
    );
  }

  return (
    <div id="schema-panel" className="flex flex-col h-full bg-zinc-950 border border-zinc-900 rounded-xl overflow-hidden shadow-2xl">
      {/* Header Panel */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/60 border-b border-zinc-900">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-teal-400" />
          <span className="text-xs font-semibold tracking-wider uppercase text-zinc-200 font-mono">
            Modelagem do Banco
          </span>
          <span className="px-2 py-0.5 text-[10px] font-mono bg-zinc-800 text-teal-400 rounded-full">
            {tables.length} {tables.length === 1 ? 'tabela' : 'tabelas'}
          </span>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-zinc-950 p-1 rounded-lg border border-zinc-800/80">
          <button
            id="toggle-diagram-mode"
            onClick={() => setViewMode('diagram')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'diagram'
                ? 'bg-zinc-850 text-teal-400 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Diagrama ERD
          </button>
          <button
            id="toggle-list-mode"
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'list'
                ? 'bg-zinc-850 text-teal-400 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Tabelas
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 overflow-auto relative bg-zinc-950 min-h-[250px] lg:min-h-0">
        {viewMode === 'diagram' ? (() => {
          const relations = getRelationsData();
          return (
            <div
              id="erd-canvas"
              ref={containerRef}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onClick={() => {
                setActiveTable(null);
                setActiveRelationMenu(null);
              }}
              className="w-full h-full min-h-[500px] bg-[radial-gradient(#18181b_1px,transparent_1px)] [background-size:16px_16px] relative select-none"
              style={{ width: '1000px', height: '1000px' }}
            >
              {/* SVG Connector layer */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                {relations.paths}
              </svg>

              {/* HTML Cardinality Badges */}
              {relations.badges}

              {/* Floating Cardinality Selector Popover */}
              {activeRelationMenu && (
                <div
                  id="cardinality-menu"
                  style={{
                    position: 'absolute',
                    left: `${activeRelationMenu.x}px`,
                    top: `${activeRelationMenu.y - 12}px`,
                    transform: 'translate(-50%, -100%)',
                  }}
                  className="z-30 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-3 flex flex-col gap-2 min-w-[170px] animate-fade-in"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5 mb-1 select-none">
                    <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-zinc-400">Cardinalidade</span>
                    <button
                      onClick={() => setActiveRelationMenu(null)}
                      className="text-zinc-500 hover:text-zinc-300 text-xs font-mono cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['1-1', '1-n', 'n-1', 'n-n'] as const).map((card) => {
                      const isSelected = (cardinalities[activeRelationMenu.relKey] || '1-n') === card;
                      return (
                        <button
                          key={card}
                          onClick={() => handleSelectCardinality(activeRelationMenu.relKey, card)}
                          className={`px-2.5 py-1.5 rounded text-xs font-mono font-bold border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-teal-950 border-teal-500/50 text-teal-400 shadow-md'
                              : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-900 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {card.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Draggable Tables */}
              {tables.map((table) => {
                const pos = positions[table.name] || { x: 40, y: 40 };
                const isSelected = activeTable === table.name;

                return (
                  <div
                    id={`table-card-${table.name}`}
                    key={table.name}
                    style={{
                      position: 'absolute',
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      width: '220px',
                    }}
                    className={`z-10 rounded-lg border text-xs overflow-hidden transition-all duration-150 bg-zinc-900 shadow-lg ${
                      isSelected
                        ? 'border-teal-500 ring-2 ring-teal-500/10 shadow-teal-950/20'
                        : 'border-zinc-800 hover:border-zinc-700'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveTable(table.name);
                    }}
                  >
                    {/* Table Header / Draggable zone */}
                    <div
                      onMouseDown={(e) => handleMouseDown(table.name, e)}
                      className="flex items-center justify-between px-3 py-2 bg-zinc-850 border-b border-zinc-800 cursor-grab active:cursor-grabbing hover:bg-zinc-800 transition-colors"
                    >
                      <div className="flex items-center gap-2 font-mono font-bold text-zinc-100 truncate">
                        <Database className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        {table.name}
                      </div>
                      <span className="text-[10px] text-zinc-400 font-mono bg-zinc-900 px-1.5 py-0.5 rounded">
                        {table.rowCount} rows
                      </span>
                    </div>

                    {/* Table Columns List */}
                    <div className="p-2 space-y-1 bg-zinc-900/40">
                      {table.columns.map((col) => {
                        const isFk = table.foreignKeys.some(fk => fk.from.toLowerCase() === col.name.toLowerCase());
                        return (
                          <div
                            key={col.name}
                            className="flex items-center justify-between py-0.5 px-1.5 rounded hover:bg-zinc-800/40"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {col.pk ? (
                                <Key className="w-3 h-3 text-amber-400 shrink-0" title="Primary Key" />
                              ) : isFk ? (
                                <Link2 className="w-3 h-3 text-teal-400 shrink-0" title="Foreign Key" />
                              ) : (
                                <div className="w-3" />
                              )}
                              <span className={`font-mono text-xs truncate ${col.pk ? 'text-amber-200 font-medium' : 'text-zinc-300'}`}>
                                {col.name}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-zinc-500 tracking-tight ml-2">
                              {col.type || 'NUM'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()
        : (
          /* Plain List Schema Explorer */
          <div id="schema-list-view" className="p-4 space-y-6">
            {tables.map((table) => (
              <div
                key={table.name}
                className="rounded-lg border border-zinc-900 bg-zinc-900/20 p-4 hover:border-zinc-800 transition-all"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-900">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-teal-400" />
                    <h3 className="font-mono font-bold text-sm text-zinc-100">{table.name}</h3>
                    <span className="text-[10px] text-zinc-500 font-mono bg-zinc-900 px-2 py-0.5 rounded">
                      {table.rowCount} registros
                    </span>
                  </div>
                </div>

                {/* Grid columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {table.columns.map((col) => {
                    const fkRef = table.foreignKeys.find(fk => fk.from.toLowerCase() === col.name.toLowerCase());
                    return (
                      <div
                        key={col.name}
                        className="flex items-center justify-between p-2 rounded bg-zinc-900/60 border border-zinc-850"
                      >
                        <div className="flex items-center gap-2">
                          {col.pk && <Key className="w-3.5 h-3.5 text-amber-400" title="Chave Primária" />}
                          {fkRef && <Link2 className="w-3.5 h-3.5 text-teal-400" title="Chave Estrangeira" />}
                          <span className="font-mono text-xs text-zinc-200">{col.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-950 text-zinc-400">
                            {col.type || 'ANY'}
                          </span>
                          {col.notnull && (
                            <span className="text-[9px] text-rose-400 font-mono tracking-tighter">NOT NULL</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Foreign Key references listed at the bottom */}
                {table.foreignKeys.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-zinc-900/60">
                    <h4 className="text-[10px] uppercase tracking-wider text-zinc-500 font-mono mb-1.5">Relações (Chaves Estrangeiras)</h4>
                    <div className="space-y-1">
                      {table.foreignKeys.map((fk, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                          <span className="text-teal-400">{fk.from}</span>
                          <span className="text-zinc-600">→</span>
                          <span>{fk.table}({fk.to || 'id'})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Canvas Hint Footer */}
      {viewMode === 'diagram' && (
        <div className="px-4 py-2 bg-zinc-900/20 border-t border-zinc-900 text-[10px] text-zinc-500 font-sans flex items-center justify-between">
          <span>💡 Clique e arraste as tabelas para reorganizar o diagrama.</span>
          <span>Role para navegar no canvas.</span>
        </div>
      )}
    </div>
  );
}
