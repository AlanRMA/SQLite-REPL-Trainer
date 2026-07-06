/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TableColumn {
  cid: number;
  name: string;
  type: string;
  notnull: boolean;
  dflt_value: any;
  pk: boolean;
}

export interface ForeignKey {
  id: number;
  seq: number;
  table: string; // The referenced table name
  from: string;  // The column name in the source table
  to: string;    // The column name in the referenced table
}

export interface TableMeta {
  name: string;
  columns: TableColumn[];
  foreignKeys: ForeignKey[];
  rowCount: number;
}

export interface QueryResult {
  columns: string[];
  values: any[][];
  rowsAffected: number;
  executionTimeMs: number;
  query: string;
  error?: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: 'Fácil' | 'Médio' | 'Difícil';
  starterQuery: string;
  expectedQuery: string;
  hint: string;
}

export interface DatabaseTemplate {
  id: string;
  name: string;
  icon: string;
  description: string;
  initialSql: string;
  challenges: Challenge[];
}

export interface TablePosition {
  x: number;
  y: number;
}
