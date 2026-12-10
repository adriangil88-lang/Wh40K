const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),crypto=require('crypto');
const {Syncer}=require('./sync.js');
const srv=fs.mkdtempSync(path.join(os.tmpdir(),'srv')),loc=fs.mkdtempSync(path.join(os.tmpdir(),'loc'));
const put=(p,c)=>{fs.mkdirSync(path.dirname(path.join(srv,p)),{recursive:true});fs.writeFileSync(path.join(srv,p),c)};
const man=(ver)=>{const files=[];const walk=d=>{for(const f of fs.readdirSync(d)){const x=path.join(d,f);if(fs.statSync(x).isDirectory())walk(x);else if(f!=='assets.json'){const rel=path.relative(srv,x);const b=fs.readFileSync(x);files.push({p:rel,s:b.length,h:crypto.createHash('sha1').update(b).digest('hex').slice(0,16),g:rel.startsWith('m/')?'models':'core'})}}};walk(srv);fs.writeFileSync(path.join(srv,'assets.json'),JSON.stringify({version:ver,groups:[{id:'core'},{id:'models'}],files}))};
put('play.html','v1');put('engine.js','e1');put('m/a.bin','AAAA');man('v1');
const s=http.createServer((q,r)=>{const f=path.join(srv,decodeURIComponent(q.url.split('?')[0]));if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200);r.end(fs.readFileSync(f))}else{r.writeHead(404);r.end()}}).listen(0,async()=>{
 try{const S=new Syncer({dir:path.join(loc,'www'),remote:'http://127.0.0.1:'+s.address().port+'/'});
 let r=await S.sync();assert.equal(r.downloaded,2,'core: 2 archivos (los modelos no se piden sin haber descargado nada de ellos)');assert(!fs.existsSync(path.join(loc,'www','m/a.bin')));
 r=await S.sync({groups:['models']});assert.equal(r.downloaded,1);assert.equal(fs.readFileSync(path.join(loc,'www','m/a.bin'),'utf8'),'AAAA');
 r=await S.sync();assert.equal(r.downloaded,0,'sin cambios');assert(!r.updated);
 put('engine.js','e2');put('m/a.bin','BBBBB');put('m/b.bin','CC');fs.unlinkSync(path.join(srv,'play.html'));man('v2');
 r=await S.sync();assert.equal(r.version,'v2');assert(r.updated);assert(r.coreChanged);assert.equal(r.downloaded,3,'engine + a.bin + b.bin (grupo models ya descargado)');assert.equal(r.removed,1);
 assert.equal(fs.readFileSync(path.join(loc,'www','engine.js'),'utf8'),'e2');assert(!fs.existsSync(path.join(loc,'www','play.html')));assert.equal(fs.readFileSync(path.join(loc,'www','m/a.bin'),'utf8'),'BBBBB');
 // seguridad: ruta fuera de la carpeta
 await assert.rejects(()=>S.fetchOne({p:'../x',s:0,h:''},{}),/fuera de la carpeta/);
 // tamaño erróneo -> error y no deja archivo
 put('engine.js','e3-más-largo');man('v3');const m=JSON.parse(fs.readFileSync(path.join(srv,'assets.json')));m.files.find(f=>f.p==='engine.js').s=3;
 r=await S.sync({manifest:m});assert.equal(r.failed,1);assert(!fs.existsSync(path.join(loc,'www','engine.js.part')));assert.equal(S.installed().version,'v2','no cambia la versión instalada si hubo fallos');
 console.log('sync OK');}catch(e){console.error(e);process.exitCode=1}finally{s.close()}});
