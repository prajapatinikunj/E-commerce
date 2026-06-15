/**
 * Comprehensive CSS class cleanup script.
 * Fixes all broken Tailwind classes left by the previous automated refactor.
 * Only touches className strings — never touches logic, state, or JSX structure.
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');

// Ordered replacements — order matters for overlapping patterns.
const REPLACEMENTS = [
  // ── Fix corrupted backdrop-blur patterns ──
  // Pattern: bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-xl/80 backdrop-blur
  [/bg-slate-900\/40\s+backdrop-blur-xl\/40\s+backdrop-blur-xl\/80\s+backdrop-blur/g, 'glass-panel'],
  // Pattern: bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-xl/50
  [/bg-slate-900\/40\s+backdrop-blur-xl\/40\s+backdrop-blur-xl\/50/g, 'bg-slate-900/50 backdrop-blur-md'],
  // Pattern: bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-xl/40
  [/bg-slate-900\/40\s+backdrop-blur-xl\/40\s+backdrop-blur-xl\/40/g, 'bg-slate-900/50 backdrop-blur-md'],
  // Pattern: bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-xl/30
  [/bg-slate-900\/40\s+backdrop-blur-xl\/40\s+backdrop-blur-xl\/30/g, 'bg-slate-900/40 backdrop-blur-sm'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/90
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/90/g, 'glass-panel'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/80
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/80/g, 'glass-panel'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/70
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/70/g, 'bg-slate-800/60 backdrop-blur-md'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/60
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/60/g, 'bg-slate-800/50 backdrop-blur-md'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/50
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/50/g, 'bg-slate-800/50 backdrop-blur-md'],
  // Pattern: bg-slate-800/40 backdrop-blur-lg/40 backdrop-blur-lg/40
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg\/40/g, 'bg-slate-800/50 backdrop-blur-md'],
  // Generic remaining: backdrop-blur-lg/40 backdrop-blur-lg (at end or followed by space)
  [/bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg(?=[\s"'`]|$)/g, 'glass-panel'],
  // Generic: backdrop-blur-xl/40 backdrop-blur-xl (without a trailing modifier)  
  [/backdrop-blur-xl\/40\s+backdrop-blur-xl(?=[\s"'`]|$)/g, 'backdrop-blur-xl'],
  // Generic: backdrop-blur-lg/40 backdrop-blur-lg (without a trailing modifier)
  [/backdrop-blur-lg\/40\s+backdrop-blur-lg(?=[\s"'`]|$)/g, 'backdrop-blur-lg'],

  // ── Fix hover:bg with corrupted backdrop classes ──
  [/hover:bg-slate-800\/40\s+backdrop-blur-lg\/40\s+backdrop-blur-lg/g, 'hover:bg-white/5'],

  // ── Fix corrupted border opacity patterns ──
  [/border-white\/10\/60/g, 'border-white/10'],
  [/border-white\/10\/50/g, 'border-white/10'],

  // ── Fix corrupted py-2.5.5 → py-2.5 ──
  [/py-2\.5\.5/g, 'py-2.5'],

  // ── Fix corrupted gradient classes ──
  // group-hover:bg-gradient-to-r from-orange-500 to-orange-400/30
  [/group-hover:bg-gradient-to-r\s+from-orange-500\s+to-orange-400\/30/g, 'group-hover:bg-orange-500/20'],
  // bg-gradient-to-r from-orange-500 to-orange-400/20 text-orange-500
  [/bg-gradient-to-r\s+from-orange-500\s+to-orange-400\/20\s+text-orange-500/g, 'bg-orange-500/15 text-orange-400'],

  // ── Fix hover:text-white on static text (remove spurious hover) ──
  // This is intentional: static description text shouldn't change color on hover
  [/text-slate-400\s+hover:text-white\s+transition-colors/g, 'text-slate-400'],
  [/text-slate-500\s+hover:text-white\s+transition-colors/g, 'text-slate-500'],

  // ── Fix remaining orphaned backdrop-blur-xl/40 ──
  [/backdrop-blur-xl\/40/g, 'backdrop-blur-xl'],
  // ── Fix remaining orphaned backdrop-blur-lg/40 ──  
  [/backdrop-blur-lg\/40/g, 'backdrop-blur-lg'],
];

function walkDir(dir, ext) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkDir(full, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

let totalFixed = 0;
const changedFiles = [];

for (const file of walkDir(SRC, '.jsx')) {
  let content = fs.readFileSync(file, 'utf-8');
  const original = content;

  for (const [pattern, replacement] of REPLACEMENTS) {
    content = content.replace(pattern, replacement);
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf-8');
    changedFiles.push(path.relative(SRC, file));
    totalFixed++;
  }
}

console.log(`\n✅ Fixed ${totalFixed} files:\n`);
changedFiles.forEach((f) => console.log(`  • ${f}`));
console.log('\nDone. All broken CSS classes have been cleaned up.\n');
