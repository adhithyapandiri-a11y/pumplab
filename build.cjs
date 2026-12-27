const fs=require('node:fs'),esbuild=require('esbuild');
for (const dir of ['assets','dist']) fs.mkdirSync(dir,{recursive:true});
const source=fs.readFileSync('model.js','utf8')+'\n'+fs.readFileSync('app.js','utf8');
const names=[...new Set([...source.matchAll(/\bT\.(\w+)/g)].map(m=>m[1]))];
esbuild.buildSync({stdin:{contents:'export { '+names.join(',')+' } from "three";export {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";',resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'T',outfile:'assets/three.min.js',minify:true});
fs.writeFileSync('assets/scene.js','(()=>{const {RoundedBoxGeometry}=T;\n'+source.replace(/^import .*$/gm,'')+'\n})();');
const lucide=require('lucide');
const iconNames='Box Layers Simulation Play Pause Activity ChartLine Waves Sun Moon Tags Minus Plus Scan Maximize Minimize RotateCcw ChevronRight BookOpen X Download Focus Eye EyeOff MoveVertical Orbit Container Syringe MoveRight Unplug GlassWater Cylinder SlidersHorizontal Droplets Axis3d Timer ArrowUpRight PanelsTopLeft Wrench Check'.split(' ');
const icons=Object.fromEntries(iconNames.filter(n=>lucide[n]).map(n=>[n,lucide[n][2].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).filter(([k])=>k!=='key').map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')]));
const read=f=>fs.readFileSync(f,'utf8');
const app='const ICONS='+JSON.stringify(icons)+';\n'+read('equations.js')+'\n'+read('assets/scene.js');
const font=fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');
const html=read('shell.html').replace('/*CSS*/',()=>read('design.css').replace('FONT64',font)).replace('/*THREE*/',()=>read('assets/three.min.js')).replace('/*APP*/',()=>app);
const doc=html+'\n<!-- '+['three.LICENSE','node_modules/lucide/LICENSE','node_modules/@fontsource-variable/inter/LICENSE'].map(read).join('\n').replaceAll('--','- -')+' -->';
fs.writeFileSync('dist/index.html',doc);
if (!process.env.VERCEL) {
  fs.writeFileSync('index.html',doc);
  if (fs.existsSync('../Project-32-PumpLab.html')) fs.writeFileSync('../Project-32-PumpLab.html',doc);
}
