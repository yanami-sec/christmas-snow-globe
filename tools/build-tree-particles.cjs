const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const inline = name => '<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>';
const license = read('vendor/THREE-LICENSE.txt').replace(/-->/g,'--&gt;');
const greetingFont = fs.readFileSync(path.join(root,'assets','great-vibes-latin.woff2')).toString('base64');
const greetingLicense = read('assets/GreatVibes-OFL.txt').replace(/-->/g,'--&gt;');
const greetingStyle = '<!-- Great Vibes license\n'+greetingLicense+'\n-->\n<style>@font-face{font-family:"Great Vibes";src:url(data:font/woff2;base64,'+greetingFont+') format("woff2");font-weight:400;font-style:normal}</style>';
const butterfly = fs.readFileSync(path.join(root,'assets','ice-butterfly.webp')).toString('base64');
const butterflyLicense = read('assets/IceButterfly-MIT.txt').replace(/-->/g,'--&gt;');
const treePhotos=['sd',...Array.from({length:7},(_,i)=>'sd'+(i+1))].map(name=>
  'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets','tree-photos',name+'.webp')).toString('base64'));
const html = read('src/tree-particles.html').replace('<!-- greeting font -->',() => greetingStyle)
  .replace('<!-- scene scripts -->',() => [
  '<!-- Three.js license\n'+license+'\n-->',
  inline('vendor/three.min.js'),
  inline('src/tree-galaxy.js'),
  inline('src/tree-aurora.js'),
  inline('src/tree-village.js'),
  inline('src/tree-setting.js'),
  inline('src/tree-stardust-shell.js'),
  inline('src/tree-sleigh-art.js'),
  inline('src/tree-sleigh.js'),
  inline('src/tree-sleigh-snow.js'),
  inline('src/tree-sleigh-finale.js'),
  inline('src/tree-sleigh-gifts.js'),
  inline('src/tree-sleigh-render.js'),
  inline('src/tree-intro-effects.js'),
  inline('src/tree-ice-fireworks.js'),
  inline('src/tree-intro-optics.js'),
  inline('src/tree-greeting.js'),
  inline('src/tree-greeting-flight.js'),
  '<!-- Ice butterfly adapted from Gravity Heart\n'+butterflyLicense+'\n-->',
  '<script type="text/plain" id="ice-butterfly-texture">data:image/webp;base64,'+butterfly+'</script>',
  inline('src/tree-ice-butterfly.js'),
  inline('src/tree-snowflake-world.js'),
  inline('src/tree-ice-lake.js'),
  inline('src/tree-glass-condensation.js'),
  inline('src/tree-frost-writing.js'),
  inline('src/tree-snowflake-visit.js'),
  '<script type="application/json" id="tree-photo-data">'+JSON.stringify(treePhotos)+'</script>',
  inline('src/tree-photo-gallery.js'),
  inline('src/tree-particles.js')
].join('\n'));
const output=path.join(root,'dist','tree-particles.html');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,html);
// Keep the pink scene directly openable from Explorer and from a short local URL.
fs.writeFileSync(path.join(root,'dist','rose.html'),html.replace('<main id="scene"','<main id="scene" data-default-theme="rose"'));
console.log('Open dist/tree-particles.html in a browser.');
