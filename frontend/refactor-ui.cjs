const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src');

const walkSync = (d, callback) => {
  const files = fs.readdirSync(d);
  files.forEach((file) => {
    const filepath = path.join(d, file);
    const stats = fs.statSync(filepath);
    if (stats.isDirectory()) {
      walkSync(filepath, callback);
    } else if (stats.isFile() && (filepath.endsWith('.jsx') || filepath.endsWith('.js'))) {
      callback(filepath);
    }
  });
};

walkSync(dir, (filepath) => {
  let content = fs.readFileSync(filepath, 'utf8');
  let changed = false;

  const replaceMap = {
    'bg-slate-950': 'bg-transparent',
    'bg-slate-900': 'bg-slate-900/40 backdrop-blur-xl',
    'bg-slate-800': 'bg-slate-800/40 backdrop-blur-lg',
    'border-slate-800': 'border-white/10',
    'border-slate-700': 'border-white/10',
    'bg-token-brand': 'bg-[#0B0F19]/80 backdrop-blur-xl',
    'bg-token-brand-2': 'bg-[#0B0F19]/60 backdrop-blur-md border-b border-white/5',
    'text-[#ff8c00]': 'text-orange-500',
    'bg-[#ff8c00]': 'bg-gradient-to-r from-orange-500 to-orange-400',
    'bg-[#020617]': 'bg-[#0B0F19]',
    'text-[#e2e8f0]': 'text-slate-300',
    'bg-white text-slate-900': 'bg-white/10 text-white backdrop-blur-md hover:bg-white/20',
    'bg-black text-white hover:bg-black/90': 'bg-slate-900 text-white hover:bg-slate-800 border border-white/10 transition-colors shadow-glass',
    'ring-slate-700/50': 'ring-white/10',
  };

  for (const [oldClass, newClass] of Object.entries(replaceMap)) {
    if (content.includes(oldClass)) {
      content = content.split(oldClass).join(newClass);
      changed = true;
    }
  }

  // Regex replacements
  const btnRegex = /hover:bg-\[#ff9f1a\]/g;
  if (btnRegex.test(content)) {
    content = content.replace(btnRegex, 'hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)] transition-all');
    changed = true;
  }

  const roundedRegex = /rounded-lg/g;
  if (roundedRegex.test(content)) {
    content = content.replace(roundedRegex, 'rounded-xl');
    changed = true;
  }

  const pyRegex = /py-2/g;
  if (pyRegex.test(content)) {
    content = content.replace(pyRegex, 'py-2.5');
    changed = true;
  }
  
  if (changed) {
    fs.writeFileSync(filepath, content, 'utf8');
  }
});
console.log('UI styling classes updated globally');
