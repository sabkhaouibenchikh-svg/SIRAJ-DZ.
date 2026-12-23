# SIRAJ DZ

A simple, offline-first React web application for workers in Algeria to track daily work days and calculate monthly wages in Algerian Dinar (DZD).

## Features

- **Interactive Monthly Calendar**: Tap any day to cycle Worked (✓) → Off (✕) → Clear. Long-press or right-click any day to edit status and add notes. Friday and Saturday weekends are highlighted.
- **Automatic Wage Calculation**: Exact formula `Worked Days × Daily Wage (DZD)` with quick presets (1,000 / 1,500 / 2,000 DZD) and custom wage dialog.
- **Statistics Dashboard**: Monthly breakdown, all-time totals, attendance ratio ring, monthly earnings bar chart, and recent timestamped activity log.
- **Months & Archive**: Switch between saved months or create a new work month while preserving previous records and wages.
- **Offline Backup & Share**: Stored locally in the browser (`localStorage`). Export/import JSON backups, export UTF-8 BOM CSV spreadsheets for Excel, or share reports via email or text.
- **Bilingual (Arabic RTL / English LTR)**: Switch between Arabic (default, Algerian month names) and English at any time.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
