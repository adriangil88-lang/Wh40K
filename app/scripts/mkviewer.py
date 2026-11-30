s=open('/home/claude/gallery/index.html',encoding='utf8').read()
a=s.index("  function initGL(){"); b=s.index("  function fit(){")
new=r'''  function initGL(){
    if(gl)return true;
    gl=cv.getContext('webgl',{antialias:true,alpha:false});if(!gl)return false;
    gl.getExtension('OES_element_index_uint');aniso=gl.getExtension('EXT_texture_filter_anisotropic');
    function sh(t,src){var o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o}
    prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 vp;varying vec3 vn;varying vec2 vt;varying vec3 vw;void main(){vn=n;vt=t;vw=p;gl_Position=vp*vec4(p,1.);}'));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 vn;varying vec2 vt;varying vec3 vw;uniform vec3 col;uniform float use;uniform sampler2D tx;uniform vec3 eye;uniform vec3 key;void main(){vec3 n=normalize(vn);vec3 v=normalize(eye-vw);if(dot(n,v)<0.)n=-n;vec3 b=use>.5?texture2D(tx,vt).rgb:col;float d=max(dot(n,normalize(key)),0.);float h=.5+.5*n.y;vec3 c=b*(.30+.30*h+.55*d+.15*max(dot(n,v),0.));gl_FragColor=vec4(c,1.);}'));
    gl.linkProgram(prog);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);return true;
  }
  var aniso=null;
  function inf(u8){
    var ds=new DecompressionStream('deflate-raw');var w=ds.writable.getWriter();w.write(u8);w.close();
    return new Response(ds.readable).arrayBuffer();
  }
  function parse(buf){
    var dv=new DataView(buf),glen=dv.getUint32(0,true),nv=dv.getUint32(4,true),nt=dv.getUint32(8,true),fl=dv.getUint8(12),hu=fl&1,big=fl&2,f=new Float32Array(buf.slice(17,57));
    return inf(new Uint8Array(buf,57,glen)).then(function(raw){
      var u8=new Uint8Array(raw),o=0,i,k;
      function pl(n,w){w=w||2;var r=new Int32Array(n);for(i=0;i<n;i++){var v=u8[o+i]|(u8[o+n+i]<<8)|(w>2?u8[o+2*n+i]<<16:0);r[i]=(v>>>1)^-(v&1)}o+=n*w;return r}
      var w=big?3:2,d0=pl(nt,w),d1=pl(nt,w),d2=pl(nt,w),ix=nv>65535?new Uint32Array(nt*3):new Uint16Array(nt*3),a0=0;
      for(i=0;i<nt;i++){a0+=d0[i];ix[i*3]=a0;ix[i*3+1]=a0+d1[i];ix[i*3+2]=a0+d2[i]}
      var P=new Float32Array(nv*3),UV=new Float32Array(nv*2),s;
      for(k=0;k<3;k++){var c=pl(nv);s=0;for(i=0;i<nv;i++){s=(s+c[i])&65535;P[i*3+k]=f[k]+s/65535*f[3+k]}}
      if(hu)for(k=0;k<2;k++){var c2=pl(nv);s=0;for(i=0;i<nv;i++){s=(s+c2[i])&65535;UV[i*2+k]=f[6+k]+s/65535*f[8+k]}}
      return {nv:nv,nt:nt,ix:ix,P:P,UV:UV,hu:hu};
    });
  }
  var packs={};
  function getPiece(i){
    if(pieces[i])return pieces[i];
    return pieces[i]=fetch('m/'+i+'.bin').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(parse).catch(function(){return null});
  }
  var texs={};
  function pot(n){var p=1;while(p*2<=n)p*=2;return n-p>p*2-n&&p<2048?p*2:p}
  function getTex(i){
    if(i<0)return Promise.resolve(null);
    if(texs[i])return texs[i];
    return texs[i]=fetch('t/'+i+'.webp').then(function(r){return r.blob()}).then(function(b){return createImageBitmap(b)}).then(function(im){
      var w=pot(im.width),h=pot(im.height),c=document.createElement('canvas');c.width=w;c.height=h;
      var x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);if(im.close)im.close();
      var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
      c.width=c.height=1;return t;
    }).catch(function(){return null});
  }
  function mkMesh(p,M,c,tex){
    var n=p.nv,P=new Float32Array(p.P),N=new Float32Array(n*3),i,ix=p.ix;
    if(M)for(i=0;i<n;i++){var x=p.P[i*3],y=p.P[i*3+1],z=p.P[i*3+2];P[i*3]=M[0]*x+M[1]*y+M[2]*z+M[3];P[i*3+1]=M[4]*x+M[5]*y+M[6]*z+M[7];P[i*3+2]=M[8]*x+M[9]*y+M[10]*z+M[11]}
    for(i=0;i<p.nt;i++){
      var a=ix[i*3]*3,b=ix[i*3+1]*3,d=ix[i*3+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2];
      var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      N[a]+=nx;N[a+1]+=ny;N[a+2]+=nz;N[b]+=nx;N[b+1]+=ny;N[b+2]+=nz;N[d]+=nx;N[d+1]+=ny;N[d+2]+=nz;
    }
    var m={n:p.nt*3,col:c||[.8,.8,.8],use:tex?1:0,tex:tex,P:P},mk=function(d,sz,loc){var bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return {bf:bf,sz:sz,loc:loc}};
    m.pb=mk(P,3,'p');m.nb=mk(N,3,'n');m.tb=mk(p.UV,2,'t');
    m.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);m.it=ix instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
    return m;
  }
  function freeMeshes(){meshes.forEach(function(m){[m.pb,m.nb,m.tb].forEach(function(b){gl.deleteBuffer(b.bf)});gl.deleteBuffer(m.ib)});meshes=[];Object.keys(texs).forEach(function(k){texs[k].then(function(t){if(t)gl.deleteTexture(t)})});texs={};pieces={}}
'''
s=s[:a]+new+s[b:]
s=s.replace("gl.uniform1f(gl.getUniformLocation(prog,'use'),m.use);","gl.uniform1f(gl.getUniformLocation(prog,'use'),m.use);if(m.tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.uniform1i(gl.getUniformLocation(prog,'tx'),0)}")
a=s.index("      return Promise.all(parts.map(function(q){return getPiece(q[0])}))"); b=s.index("    }).catch(function(){ql('No se pudo cargar el modelo 3D')})")
s=s[:a]+'''      return Promise.all(parts.map(function(q){return Promise.all([getPiece(q[0]),getTex(q[1])])})).then(function(ps){
        if(my!==tok)return;
        var miss=0;
        ps.forEach(function(p,k){if(!p[0]){miss++;return}meshes.push(mkMesh(p[0],parts[k][2]||null,parts[k][3]||null,p[1]))});
        fit();cam.dist=3.0;redraw();
        ql('Modelo 3D completo · '+meshes.length+' de '+parts.length+' piezas'+(miss?' (faltan '+miss+')':''));
      });
'''+s[b:]
s=s.replace("<title>Catálogo Warhammer 40,000</title>","<title>Warhammer 40,000 Digital</title>")
s=s.replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n','').replace('<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700&family=IBM+Plex+Sans:wght@400;500&display=swap" rel="stylesheet">\n','')
open('/home/claude/app/www/index.html','w',encoding='utf8').write(s)

t=open('/home/claude/app/www/index.html',encoding='utf8').read()
t=t.replace('var my=++tok;','var my=++tok;if(gl)freeMeshes();')
open('/home/claude/app/www/index.html','w',encoding='utf8').write(t)
