# Pagelab Bills — QBO AP Bill MCP Server (`qbo-ap-bill-mcp`)

> **Free 5-Second Online QuickBooks Online AP Bill CSV Exporter & 90-Day Duplicate Checker (No Signup):** [Try Free in Browser ->](https://qordjr2037-ctrl.github.io/qbo-ap-bill-mcp/?utm_source=gh-readme) | Lightweight **Bill.com / Stampli alternative** for small-business bookkeeping: [Run Free AP Audit ->](https://4eok.185.8.106.224.sslip.io/h/O102?utm_source=gh-readme)


Zero-dependency **Model Context Protocol (MCP)** server for **Accounts Payable (AP) automation** and **QuickBooks Online (QBO) Bill entry**.

- **Free Interactive Web Tool (No Install):** [https://qordjr2037-ctrl.github.io/qbo-ap-bill-mcp/](https://qordjr2037-ctrl.github.io/qbo-ap-bill-mcp/)
- **Full Automated QBO OAuth 2.0 + Email Forwarding (`bills+@`) Service:** [Pagelab Bills (`/h/O102`)](https://4eok.185.8.106.224.sslip.io/h/O102?utm_source=github&utm_medium=readme)

## Tools Included

1. **`parse_vendor_invoice`** — Extracts vendor, invoice number, invoice/due date (with Net-N terms calculation), line items, subtotal/tax/total, and suggested QuickBooks GL expense accounts from raw invoice text or email bodies.
2. **`audit_ap_bill_duplicates`** — Audits a parsed AP bill against 90-day recent bills for exact/fuzzy duplicates, line-item math discrepancies, and missing QuickBooks required fields.
3. **`export_qbo_bill_csv`** — Exports a validated AP bill into QuickBooks Online Bill import CSV format ready for upload or approval queue.

## 1-Click Install (Claude Desktop `.mcpb`)

Download `qbo-ap-bill-mcp-1.0.0.mcpb` from [Releases](https://github.com/qordjr2037-ctrl/qbo-ap-bill-mcp/releases/latest) and double-click to install in Claude Desktop.

## Local / Manual MCP Config

```json
{
  "mcpServers": {
    "qbo-ap-bill-mcp": {
      "command": "node",
      "args": ["/path/to/qbo-ap-bill-mcp/bin/qbo-ap-bill-mcp.js"]
    }
  }
}
```

## Need Full Hands-Free QBO Bill Entry?

This MCP handles local text parsing and CSV export. For automated PDF/image vision extraction, QBO Vendor matching, 90-day live QBO duplicate checks, and auto-attached PDF Bills via email forwarding, try **[Pagelab Bills](https://4eok.185.8.106.224.sslip.io/h/O102?utm_source=github&utm_medium=readme_footer)**.
