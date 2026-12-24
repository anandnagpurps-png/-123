const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const modules = [
  'js/map.js', 'js/plants.js', 'js/quiz.js', 'js/premium.js',
  'js/atlas-plus.js', 'js/researcher.js', 'js/utils.js'
];
const run = (args, input) => {
  const result = spawnSync(process.execPath, args, { input, encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout || 'Syntax check failed\\n');
    process.exit(result.status || 1);
  }
};
run(['--check', 'main.cjs']);
for (const file of modules) {
  if (!fs.existsSync(file)) throw new Error('Missing module: ' + file);
  run(['--input-type=module', '--check'], fs.readFileSync(file, 'utf8'));
}
for (const file of ['data/plants.json', 'data/trail.json', 'data/quiz-questions.json']) {
  JSON.parse(fs.readFileSync(file, 'utf8'));
}
JSON.parse(fs.readFileSync('package.json', 'utf8'));
console.log('Syntax and JSON checks passed.');
