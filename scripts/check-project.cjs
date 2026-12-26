const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const modules = [
  'js/map.js', 'js/plants.js', 'js/quiz.js', 'js/premium.js',
  'js/atlas-plus.js', 'js/researcher.js', 'js/atlas-features.js', 'js/points.js', 'js/game.js', 'js/utils.js'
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
const plants = JSON.parse(fs.readFileSync('data/plants.json', 'utf8'));
if (Object.keys(plants).length < 1) throw new Error('Plant catalogue is empty.');
for (const [id, plant] of Object.entries(plants)) {
  if (!plant.id || !plant.name) throw new Error('Plant record is missing id/name: ' + id);
  if (plant.image && !fs.existsSync(plant.image)) throw new Error('Missing plant image: ' + plant.image);
}
for (const file of ['index.html', 'css/atlas-features.css', 'presentation/Atlas_Rasteniy_presentation.pdf']) {
  if (!fs.existsSync(file)) throw new Error('Missing required app asset: ' + file);
}
const html = fs.readFileSync('index.html', 'utf8');
for (const id of ['view-encyclopedia', 'encyclopedia-grid', 'plant-detail-dialog', 'backup-export', 'saved-profile-select', 'view-game', 'plant-game', 'researcher-point-log']) {
  if (!html.includes('id="' + id + '"')) throw new Error('Missing UI element: ' + id);
}
if (html.includes('id="view-plants"')) throw new Error('Legacy plants tab must be removed.');
if (!html.includes('data-view="view-encyclopedia"')) throw new Error('Encyclopedia navigation is missing.');
JSON.parse(fs.readFileSync('package.json', 'utf8'));
console.log('Syntax and JSON checks passed.');
