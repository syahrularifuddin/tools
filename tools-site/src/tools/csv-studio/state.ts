// Default inputs for the studio and its presets, plus the built-in sample data.
import { parseDelimited, toTable, writeDelimited } from './logic';

export const SAMPLE_CSV = `order_id,date,customer,city,product,qty,price
1001,2026-01-05,Ana Putri,Jakarta,Notebook,3,25000
1002,2026-01-06,Budi Santoso,Bandung,"Pen, blue",10,4500
1003,2026-01-06,Citra Lestari,Surabaya,Backpack,1,185000
1004,2026-01-07,Dewi Anggraini,Jakarta,Notebook,2,25000
1005,2026-01-08,Eko Prasetyo,Medan,Stapler,1,
1003,2026-01-06,Citra Lestari,Surabaya,Backpack,1,185000
1006,2026-01-09,Fajar Nugroho,Bandung,Notebook,5,25000
1007,2026-01-10,Gita Maharani,Yogyakarta,"Marker ""bold""",4,12000
1008,2026-01-11,Hadi Wijaya,Jakarta,Backpack,1,185000
1009,2026-01-12,Indah Sari,Surabaya,"Pen, blue",20,4500
`;

export const SAMPLE_JSON = `[
  { "id": 1, "name": "Ana Putri", "active": true, "address": { "city": "Jakarta", "zip": "10110" }, "tags": ["vip"] },
  { "id": 2, "name": "Budi Santoso", "active": false, "address": { "city": "Bandung", "zip": "40111" }, "tags": [] },
  { "id": 3, "name": "Citra O'Neil", "active": true, "address": { "city": "Surabaya", "zip": "60111" }, "score": 9.5 }
]
`;

export interface Opts { view: string; source: string; delimiter: string; to: string; outDelim: string; create: boolean }

export function defaults(o: Opts) {
  const tsv = o.delimiter === '\t';
  return {
    text: o.source === 'json' ? SAMPLE_JSON : tsv ? writeDelimited(toTable(parseDelimited(SAMPLE_CSV), true), { delimiter: '\t' }) : SAMPLE_CSV,
    delim: o.delimiter || 'auto',
    quote: 'auto',
    header: true,
    tab: 'clean',
    // shape
    trim: o.view === 'studio' || o.view === 'clean',
    splitCol: '', splitSep: ',', splitKeep: false,
    mergeCols: [] as string[], mergeSep: ', ', mergeName: '', mergeKeep: false,
    // finish
    fillOn: false, fill: '0',
    dropEmptyRows: true, dropIncomplete: false, dropEmptyCols: o.view === 'clean',
    dedupe: o.view === 'clean', dedupeKey: '',
    fCol: '', fOp: 'contains', fVal: '', sCol: '', sDir: 'asc',
    // chart
    cKind: 'bar', cX: '', cY: '', cAgg: 'sum', cBins: '',
    // output
    out: o.to || 'csv', outDelim: o.outDelim || ';', quoteAll: false, crlf: false, outHeader: true, bom: false,
    jsonShape: 'objects', jsonTypes: true, jsonIndent: '2',
    dialect: 'postgres', table: '', create: o.create, batch: '100', nulls: true,
  };
}

export type StudioState = ReturnType<typeof defaults>;
