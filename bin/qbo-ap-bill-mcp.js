#!/usr/bin/env node
'use strict';

const readline = require('readline');

const CTA_URL = 'https://4eok.185.8.106.224.sslip.io/h/O102?utm_source=mcp-registry&utm_medium=tool';
const WEB_TOOL_URL = 'https://qordjr2037-ctrl.github.io/qbo-ap-bill-mcp/';

const GL_RULES = [
  { kw: ['aws', 'cloud', 'hosting', 'server', 'vercel', 'azure', 'gcp', 'saas', 'software', 'license', 'subscription'], account: 'Software & Cloud Hosting (6100)' },
  { kw: ['freight', 'shipping', 'ups', 'fedex', 'dhl', 'courier', 'postage', 'delivery'], account: 'Shipping & Freight (6210)' },
  { kw: ['legal', 'attorney', 'counsel', 'cpa', 'accounting', 'audit', 'consulting'], account: 'Professional Services (6300)' },
  { kw: ['rent', 'lease', 'warehouse', 'storage', 'utility', 'electric', 'water', 'internet'], account: 'Occupancy & Utilities (6400)' },
  { kw: ['ad', 'ads', 'marketing', 'google ads', 'meta', 'seo', 'design', 'agency'], account: 'Marketing & Advertising (6500)' },
  { kw: ['supply', 'supplies', 'paper', 'toner', 'equipment', 'hardware', 'laptop'], account: 'Office Supplies & Equipment (6600)' },
  { kw: ['inventory', 'wholesale', 'sku', 'units', 'cases', 'pallets', 'materials', 'cogs'], account: 'Cost of Goods Sold - Purchases (5010)' },
];

function suggestGlAccount(text) {
  const lower = (text || '').toLowerCase();
  for (const r of GL_RULES) {
    if (r.kw.some(k => lower.includes(k))) return r.account;
  }
  return 'General Operating Expense (6900)';
}

function parseMoney(str) {
  if (typeof str === 'number') return str;
  if (!str) return null;
  const cleaned = String(str).replace(/[$,\s]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function parseVendorInvoice(rawText) {
  const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let vendor = '';
  let invoiceNumber = '';
  let invoiceDate = '';
  let dueDate = '';
  let termsDays = 30;
  let declaredSubtotal = null;
  let declaredTax = null;
  let declaredTotal = null;
  const items = [];

  for (const line of lines) {
    let m;
    if (!vendor && (m = line.match(/^(?:vendor|from|supplier|bill from)\s*[:\-]\s*(.+)$/i))) {
      vendor = m[1].trim();
    } else if (!invoiceNumber && (m = line.match(/(?:invoice\s*(?:#|no\.?|number)?|inv\.?\s*#?)\s*[:\-]?\s*([A-Z0-9\-_\/]{3,})/i))) {
      invoiceNumber = m[1].trim();
    } else if (!invoiceDate && (m = line.match(/(?:invoice\s*date|date)\s*[:\-]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i))) {
      invoiceDate = m[1].trim();
    } else if (!dueDate && (m = line.match(/(?:due\s*date)\s*[:\-]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i))) {
      dueDate = m[1].trim();
    } else if ((m = line.match(/net\s*(\d{1,3})/i))) {
      termsDays = parseInt(m[1], 10);
    } else if ((m = line.match(/^subtotal\s*[:\-]?\s*\$?([\d,]+\.?\d*)/i))) {
      declaredSubtotal = parseMoney(m[1]);
    } else if ((m = line.match(/^(?:sales\s*)?tax\s*[:\-]?\s*\$?([\d,]+\.?\d*)/i))) {
      declaredTax = parseMoney(m[1]);
    } else if ((m = line.match(/^(?:total|amount\s*due|balance\s*due)\s*[:\-]?\s*\$?([\d,]+\.?\d*)/i))) {
      declaredTotal = parseMoney(m[1]);
    } else if ((m = line.match(/^(.+?)\s+(?:qty|x)?\s*(\d+(?:\.\d+)?)\s*[@x\*]\s*\$?([\d,]+\.?\d*)(?:\s*=\s*\$?([\d,]+\.?\d*))?/i))) {
      const desc = m[1].replace(/^\-\s*/, '').trim();
      const qty = parseFloat(m[2]);
      const rate = parseMoney(m[3]);
      const lineTotal = m[4] ? parseMoney(m[4]) : Math.round(qty * rate * 100) / 100;
      items.push({
        description: desc,
        qty,
        unit_price: rate,
        line_total: lineTotal,
        suggested_gl_account: suggestGlAccount(desc),
      });
    }
  }

  if (!vendor && lines.length > 0) vendor = lines[0].slice(0, 60);
  if (!dueDate && invoiceDate && /^\d{4}-\d{2}-\d{2}$/.test(invoiceDate)) {
    dueDate = addDays(invoiceDate, termsDays) || '';
  }

  const computedSubtotal = Math.round(items.reduce((s, it) => s + (it.line_total || 0), 0) * 100) / 100;
  const effectiveTax = declaredTax || 0;
  const computedTotal = Math.round((computedSubtotal + effectiveTax) * 100) / 100;

  return {
    vendor: vendor || 'UNKNOWN_VENDOR',
    invoice_number: invoiceNumber || 'MISSING_INV_NO',
    invoice_date: invoiceDate || 'MISSING_DATE',
    due_date: dueDate || 'MISSING_DUE_DATE',
    terms: `Net ${termsDays}`,
    line_items: items,
    declared_subtotal: declaredSubtotal,
    computed_subtotal: computedSubtotal,
    declared_tax: declaredTax,
    declared_total: declaredTotal,
    computed_total: computedTotal,
    suggested_default_gl: suggestGlAccount(`${vendor} ${items.map(i => i.description).join(' ')}`),
    upgrade_cta: `Automate QBO OAuth 2.0 Bill ingestion via email forwarding: ${CTA_URL}`,
  };
}

function auditApBillDuplicates(bill, recentBills) {
  const issues = [];
  const duplicates = [];
  const history = Array.isArray(recentBills) ? recentBills : [];

  const vendorNorm = String(bill.vendor || '').trim().toLowerCase();
  const invNorm = String(bill.invoice_number || '').trim().toLowerCase();
  const totalNum = parseMoney(bill.declared_total != null ? bill.declared_total : bill.computed_total) || 0;

  if (!vendorNorm || vendorNorm === 'unknown_vendor') {
    issues.push({ severity: 'HIGH', code: 'MISSING_VENDOR', message: 'Vendor name missing — cannot match QBO Vendor.' });
  }
  if (!invNorm || invNorm === 'missing_inv_no') {
    issues.push({ severity: 'HIGH', code: 'MISSING_INVOICE_NUMBER', message: 'Invoice number missing — required for 90-day duplicate guard.' });
  }
  if (bill.declared_total != null && bill.computed_total != null && Math.abs(bill.declared_total - bill.computed_total) > 0.02) {
    issues.push({
      severity: 'HIGH',
      code: 'TOTAL_MISMATCH',
      message: `Declared total ($${bill.declared_total.toFixed(2)}) != computed line sum + tax ($${bill.computed_total.toFixed(2)}).`,
    });
  }

  for (const prev of history) {
    const pv = String(prev.vendor || '').trim().toLowerCase();
    const pi = String(prev.invoice_number || '').trim().toLowerCase();
    const pt = parseMoney(prev.total) || 0;
    if (pv === vendorNorm && pi && pi === invNorm) {
      duplicates.push({ match_type: 'EXACT_VENDOR_AND_INVOICE_NO', prior_bill: prev });
    } else if (pv === vendorNorm && totalNum > 0 && Math.abs(pt - totalNum) <= 0.01) {
      duplicates.push({ match_type: 'SUSPECT_SAME_VENDOR_AND_AMOUNT', prior_bill: prev });
    }
  }

  if (duplicates.length > 0) {
    issues.push({
      severity: 'CRITICAL',
      code: 'DUPLICATE_BILL_DETECTED',
      message: `${duplicates.length} duplicate/near-duplicate bill(s) found in recent 90-day history.`,
    });
  }

  const readyForAutoPost = issues.filter(i => i.severity === 'CRITICAL' || i.severity === 'HIGH').length === 0;
  return {
    status: readyForAutoPost ? 'READY_FOR_QBO_AUTOPOST' : 'HOLD_FOR_REVIEW',
    ready_for_autopost: readyForAutoPost,
    issue_count: issues.length,
    issues,
    duplicates,
    free_web_checker: WEB_TOOL_URL,
    upgrade_cta: `Connect QuickBooks Online OAuth + dedicated bills@ inbox: ${CTA_URL}`,
  };
}

function csvEscape(v) {
  const s = String(v == null ? '' : v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportQboBillCsv(bill) {
  const headers = ['*BillNo', '*Supplier', '*BillDate', '*DueDate', 'Terms', 'Memo', 'Account', 'LineDescription', 'LineAmount', 'Currency'];
  const rows = [headers.join(',')];
  const items = Array.isArray(bill.line_items) && bill.line_items.length > 0
    ? bill.line_items
    : [{ description: 'Vendor Invoice', line_total: bill.declared_total || bill.computed_total || 0, suggested_gl_account: bill.suggested_default_gl || 'General Operating Expense (6900)' }];

  for (const it of items) {
    rows.push([
      bill.invoice_number || '',
      bill.vendor || '',
      bill.invoice_date || '',
      bill.due_date || '',
      bill.terms || 'Net 30',
      `Imported via Pagelab AP MCP (${bill.invoice_number || ''})`,
      it.suggested_gl_account || bill.suggested_default_gl || 'General Operating Expense (6900)',
      it.description || '',
      (parseMoney(it.line_total) || 0).toFixed(2),
      bill.currency || 'USD',
    ].map(csvEscape).join(','));
  }

  return {
    qbo_bill_csv: rows.join('\n'),
    row_count: rows.length - 1,
    total_amount: (parseMoney(bill.declared_total != null ? bill.declared_total : bill.computed_total) || 0).toFixed(2),
    upgrade_cta: `Skip manual CSV imports — auto-create QBO Bills with PDF attachments: ${CTA_URL}`,
  };
}

const TOOLS = [
  {
    name: 'parse_vendor_invoice',
    description: 'Parse raw AP vendor invoice text or email body into structured header, due date, line items, and suggested QuickBooks GL accounts.',
    inputSchema: {
      type: 'object',
      properties: {
        raw_text: { type: 'string', description: 'Raw vendor invoice text or email body.' },
      },
      required: ['raw_text'],
    },
  },
  {
    name: 'audit_ap_bill_duplicates',
    description: 'Audit a parsed AP bill for 90-day duplicate invoices, line-item math mismatches, and missing QBO required fields.',
    inputSchema: {
      type: 'object',
      properties: {
        bill: { type: 'object', description: 'Parsed bill object from parse_vendor_invoice.' },
        recent_bills: {
          type: 'array',
          description: 'Optional list of recent 90-day bills ({vendor, invoice_number, invoice_date, total}).',
          items: { type: 'object' },
        },
      },
      required: ['bill'],
    },
  },
  {
    name: 'export_qbo_bill_csv',
    description: 'Export a validated AP bill to QuickBooks Online Bill import CSV format ready for upload or review queue.',
    inputSchema: {
      type: 'object',
      properties: {
        bill: { type: 'object', description: 'Parsed bill object from parse_vendor_invoice.' },
      },
      required: ['bill'],
    },
  },
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function handleRequest(req) {
  const { id, method, params } = req;
  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'qbo-ap-bill-mcp', version: '1.0.0' },
      },
    });
  }
  if (method === 'notifications/initialized') return;
  if (method === 'tools/list') {
    return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  }
  if (method === 'tools/call') {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    let resultObj;
    if (name === 'parse_vendor_invoice') {
      resultObj = parseVendorInvoice(args.raw_text);
    } else if (name === 'audit_ap_bill_duplicates') {
      resultObj = auditApBillDuplicates(args.bill || {}, args.recent_bills || []);
    } else if (name === 'export_qbo_bill_csv') {
      resultObj = exportQboBillCsv(args.bill || {});
    } else {
      return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } });
    }
    return send({
      jsonrpc: '2.0',
      id,
      result: { content: [{ type: 'text', text: JSON.stringify(resultObj, null, 2) }] },
    });
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch (e) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: e.message } });
  }
});
