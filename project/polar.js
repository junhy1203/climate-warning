// Procedural landscape: a displaced ice mesh and two full-screen passes.
const canvas=$('polar')
const clamp01=x=>Math.max(0,Math.min(1,x))
function polarRenderer(gl){
 const vertex=`#version 300 es
 out vec2 uv;
 void main(){
   vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   uv=a;gl_Position=vec4(a*2.-1.,0.,1.);
 }`
 const fragment=`#version 300 es
 precision highp float;
 uniform sampler2D noiseMap;
 uniform sampler2D reflection;
 uniform vec3 level;
 uniform float aspect,clock;
 out vec4 color;
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   return texture(noiseMap,(i+.5+f*f*(3.-2.*f))/256.).r;
 }
 float fb(vec2 p){
   float v=0.,a=.52;
   for(int i=0;i<7;i++){
     v+=a*noise(p);
     p=mat2(1.62,1.29,-1.29,1.62)*p+17.24;a*=.486;
   }
   return v;
 }
 `
 const sky=fragment+`
 in vec2 uv;
 void main(){
   float heat=level.x,storm=level.y;
   vec2 p=vec2((uv.x-.5)*aspect,uv.y-.465);
   float y=max(p.y,0.);
   float sun=length(p-vec2(-.258,.12));
   float horizon=exp(-4.8*y);
   vec3 blue=mix(vec3(.029,.205,.41),vec3(.78,.914,.97),horizon);
   vec3 warm=mix(vec3(.22,.045,.12),vec3(1.,.59,.23),horizon);
   vec3 fire=mix(vec3(.085,.008,.03),vec3(1.,.115,.025),sqrt(horizon));
   vec3 skyCol=mix(mix(blue,warm,smoothstep(.10,.72,heat)),fire,smoothstep(.42,1.,heat));
   vec3 sunlight=mix(vec3(1.,.86,.6),vec3(1.,.21,.025),heat);
   skyCol+=sunlight*.77*exp(-sun*7.);
   vec2 q=vec2(p.x*2.1/(y+.38),3.4/(y+.32));
   q.x+=.72*storm+clock*.065;
   q.y+=clock*.019;
   float warp=fb(q*.74);
   float n=fb(q+vec2(warp*1.1,warp*.92));
   float bank=abs(p.x)/aspect*1.45+.68*y+.32*(warp-.5);
   float front=smoothstep(.80,1.13,bank+storm*1.28);
   float mass=n+.20*(warp-.5)+.32*storm+.10*y;
   float cover=front*smoothstep(.45,.70,mass)*smoothstep(.018,.225,y)*smoothstep(.015,.26,storm);
   float shade=smoothstep(.44,.92,mass);
   vec3 cloud=mix(vec3(.39,.49,.60),vec3(.04,.063,.095),shade);
   cloud=mix(cloud,vec3(.009,.013,.021),storm*(.66+.26*shade));
   cloud+=sunlight*(.18+heat*.62)*exp(-4.9*sun)*(1.-shade);
   cloud+=.25*(fb(q*3.)-.5)*(1.-.78*storm);
   skyCol=mix(skyCol,cloud,cover);
   skyCol+=sunlight*(.45*exp(-sun*19.)+.86*(1.-smoothstep(.011,.013,sun)))*(1.-cover*.95);
   for(int k=0;k<3;k++){
     float j=float(k);
     float hills=(.102-j*.021)*fb(vec2(p.x*6.+j*103.,13.6+j))+.014-j*.007;
     vec3 rock=mix(vec3(.155,.267,.365),vec3(.22,.075,.079),heat)*(.95-.26*j);
     rock+=.12*sunlight*exp(-sun*5.);
     skyCol=mix(skyCol,rock,1.-smoothstep(hills-.002,hills,p.y));
   }
   color=vec4(skyCol,1.);
 }`
 const iceVertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 shape;
 uniform float aspect,compact;
 uniform vec3 level;
 out vec3 world;
 out float fracture;
 void main(){
   float loss=level.z;
   float h=shape.z-loss*shape.w;
   if(loss>1.699)h=-.01;
   vec2 ground=shape.xy;
   world=vec3(ground.x,h,ground.y);fracture=shape.w;
   vec2 s=vec2(mix((ground.x+.036)/aspect+.5,.716+ground.x*.526,compact),.417+(h-ground.y*.115)*(1.-.43*compact));
   gl_Position=vec4(s*2.-1.,-ground.y,1.);
 }`
 const iceFrag=fragment+`
 in vec3 world;
 in float fracture;
 void main(){
   if(world.y<0.)discard;
   vec3 N=normalize(cross(dFdx(world),dFdy(world)));
   if(N.z<0.)N=-N;
   float wall=1.-smoothstep(.085,.185,world.y);
   vec2 st=vec2(world.x+world.z*.08,world.y);
   float grain=fb(vec2(world.x*37.,world.y*49.));
   st.x+=wall*.014*(grain-.5);
   float veins=fb(st*vec2(95.,17.)+vec2(9.*world.y,3.));
   float chips=fb(st*225.);
   float light=clamp(dot(N,normalize(vec3(-.79,.62,.20)))+.24*(chips-.5),0.,1.);
   light=mix(light,.12+.64*grain+.32*chips,wall*.72);
   float snow=smoothstep(.32,.84,N.y+.45*(veins-.5)+.18*world.y);
   float deep=smoothstep(.35,.7,veins);
   vec3 base=mix(vec3(.032,.14,.25),vec3(.125,.57,.75),deep);
   base+=vec3(.016,.16,.16)*exp(-world.y*10.);
   base=mix(base,vec3(.62,.81,.94),snow);
   vec3 sun=mix(vec3(1.,.95,.86),vec3(1.,.40,.20),level.x);
   vec3 rock=base*(.58+.27*chips)+sun*light*(.25+.42*snow);
   rock+=vec3(.17,.34,.4)*smoothstep(.60,.82,veins)*(.36+light);
   rock*=1.-.37*smoothstep(.5,.72,fracture);
   float foot=1.-smoothstep(.0,.095+.025*veins,world.y);
   float fissures=fb(st*vec2(170.,34.)+veins*.44);
   vec3 wet=mix(vec3(.016,.095,.16),vec3(.13,.55,.68),fissures*veins+.35*light);
   rock=mix(rock,wet,foot*.68)+wall*(grain-.5)*vec3(.13,.24,.30);
   rock=mix(rock,vec3(.52,.79,.89),1.-smoothstep(0.,.005*chips,world.y));
   color=vec4(rock,0.);
 }`
 const ocean=fragment+`
 in vec2 uv;
 void main(){
   float line=.465;
   vec4 original=texture(reflection,uv);
   if(uv.y>=line){color=vec4(original.rgb,1.);return;}
   bool onIce=original.a<.5;
   if(onIce && (uv.y>.453 || texture(reflection,uv-vec2(0.,.018)).a<.5)){
      color=vec4(original.rgb,1.);return;
   }
   float d=line-uv.y,x=(uv.x-.5)*aspect;
   vec2 p=vec2(19.*x/(d+.22),45./(d+.11));
   vec2 drift=vec2(clock*.63,clock*1.53);
   float swell=sin(26.*d-clock*1.45+x*3.+noise(vec2(x*8.,d*9.)))*.33;
   float wave=fb(p+drift+noise(p*.5-drift*.35)+swell)-.5;
   float ripple=noise(3.1*p-vec2(clock*1.8,clock*3.4))-.5;
   vec2 look=vec2(uv.x+wave*.042/aspect,line+d*.82+(wave+.21*ripple)*(.056+d*.39));
   vec3 mirror=texture(reflection,look).rgb;
   vec3 sea=mix(vec3(.018,.108,.17),vec3(.13,.032,.038),level.x);
   vec3 c=mix(sea,mirror,.49+.28*wave-.54*d);
   float path=exp(-abs(x+.258+wave*.075)*21.);
   c+=mix(vec3(.86,.92,1.),vec3(1.,.27,.06),level.x)*path*smoothstep(.04,.29,wave+.25*ripple);
   c+=vec3(.18,.25,.33)*smoothstep(.12,.34,wave)*(.75-level.y*.4);
   if(onIce)c=original.rgb;
   // The reflection alpha marks the current ice footprint. Trace from either side
   // of the contact line so foam rolls up the face and washes back into the sea.
   if(uv.y>.302 && uv.y<.458){
     float reach=onIce?-.017:.036;
     float distanceToEdge=1.;
     for(int j=1;j<=10;j++){
       float f=float(j)*.1;
       float mask=texture(reflection,uv+vec2(0.,reach*f*f)).a;
       if((mask<.5)!=onIce){distanceToEdge=f*f;break;}
     }
     if(distanceToEdge<1.){
       float pulse=.5+.5*sin(clock*3.3+x*17.+noise(vec2(x*9.,clock*.26))*6.+d*42.);
       float crash=smoothstep(.18,.98,pulse+.36*wave);
       vec2 surface=vec2(x*102.,d*236.);
       float froth=fb(surface+vec2(clock*.7,-clock*2.2)+wave*1.6);
       float spray=noise(surface*4.+vec2(-clock*2.,clock*3.));
       float radius=.10+crash*(.32+.52*froth);
       float wash=1.-smoothstep(.0,radius,distanceToEdge);
       float bubbles=smoothstep(.31,.68,froth+.35*spray+.14*wave-.29*distanceToEdge);
       c=mix(c,vec3(1.12,1.21,1.25),wash*(.18+.94*bubbles)*(.53+.64*crash));
     }
   }
   color=vec4(c,1.);
 }`
 function program(v,f){
  const p=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  gl.uniform1i(gl.getUniformLocation(p,'noiseMap'),0)
  gl.uniform1i(gl.getUniformLocation(p,'reflection'),1)
  return {p,compact:gl.getUniformLocation(p,'compact'),clock:gl.getUniformLocation(p,'clock'),level:gl.getUniformLocation(p,'level'),aspect:gl.getUniformLocation(p,'aspect')}
 }
 const background=program(vertex,sky),ice=program(iceVertex,iceFrag),water=program(vertex,ocean)
 function texture(wrap){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  for(const i of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,i,gl.LINEAR)
  for(const i of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,i,wrap)
  return t
 }
 const noiseTex=texture(gl.REPEAT)
 let seed=4813
 const noise=Uint8Array.from({length:65536},()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed>>>24})
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,noise)
 function rough(x,y){
   const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
   const at=(i,j)=>noise[((j&255)<<8)+(i&255)]/255-.5
   return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v
 }
 const X=300,Z=154,points=[],tri=[]
 for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++){
   const x=i/X*2-1,z=j/Z*2-1
   const r=Math.hypot(x,z*.89)
   const strata=rough(x*9,z*4)*.085+rough(x*25,z*12)*.026+rough(x*54,z*36)*.011+rough(x*143,z*87)*.004
   const cliff=clamp01((.95-r+strata*1.5)*11)
   const summit=.24+.178*Math.max(0,1-1.43*Math.hypot(x+.05,z*.73))-.102*r
   const crack=Math.pow(1-Math.abs(rough(x*8+z*1.2,z*1.3))*2,12)
   // Close the outer rim below sea level even at zero melt.
   const rim=clamp01((1-Math.max(Math.abs(x),Math.abs(z)))*(13+11*rough(x*12,8)))
   
   const h=(summit+strata-.022*crack)*cliff*rim-.012
   const loss=.285+.124*r+.105*crack+.095*rough(5*x,4*z)+.025*rough(25*x,z*11)
   // Vary the projection of whole ridges, keeping the front surface closed.
   const ledge=.76*rough(x*5,13.6)+.42*rough(x*14,21.4)+.24*rough(x*35,12)+.12*rough(x*96,9)
   const depth=z*.268*(1+ledge*clamp01(z*1.8))
   points.push(x*.485,depth,h,loss)
   if(i<X&&j<Z){const a=j*(X+1)+i,b=a+X+1;tri.push(a,b,a+1,a+1,b,b+1)}
 }
 perch=(u,loss)=>{
   const i=Math.round(u*X)
   let height=0
   for(let j=0;j<=Z;j++){
     const k=4*(j*(X+1)+i),h=points[k+2]-loss*points[k+3]
     if(h>0)height=Math.max(height,h-points[k+1]*.115)
   }
   const mobile=compact(),x=points[4*i]
   return [(.5+(x+.036)/Math.max(.95,canvas.width/canvas.height))*(1-mobile)+(.716+x*.526)*mobile,.583-height*(1-.43*mobile)]
 }
 const mesh=gl.createVertexArray();gl.bindVertexArray(mesh)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.STATIC_DRAW)
 gl.bindVertexArray(null)
 const fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer()
 gl.activeTexture(gl.TEXTURE1)
 const target=texture(gl.CLAMP_TO_EDGE)
 let W=0,H=0,stamp=-1,last=[]
 return (heat,dark,melt,seconds)=>{
   const scale=Math.min(1.35,devicePixelRatio,1800/canvas.clientWidth,1060/canvas.clientHeight)
   const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
   if(!w||!h)return
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
   const resized=w!==W||h!==H
   if(resized){
     canvas.width=W=w;canvas.height=H=h;gl.viewport(0,0,W,H)
     gl.bindTexture(gl.TEXTURE_2D,target)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0)
     gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H)
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
   }
   function use(o){gl.useProgram(o.p);gl.uniform1f(o.compact,compact());gl.uniform1f(o.clock,seconds);gl.uniform3f(o.level,heat,dark,melt);gl.uniform1f(o.aspect,Math.max(.95,W/H))}
   if(resized||heat!==last[0]||dark!==last[1]||melt!==last[2]||(dark>.015&&seconds-stamp>.10)){
   last=[heat,dark,melt];stamp=seconds
   gl.bindTexture(gl.TEXTURE_2D,null)
   gl.clear(gl.DEPTH_BUFFER_BIT)
   use(background);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(mesh)
   use(ice);gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0)
   gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST)
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,target)
   use(water);gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
function polarFallback(){
 const c=canvas.getContext('2d')
 return (heat,dark,melt,seconds)=>{
  const w=canvas.width=1200,h=canvas.height=720
  const tint=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'
  const sky=c.createLinearGradient(0,0,0,470)
  sky.addColorStop(0,tint([25,86,153],[58,5,16],heat))
  sky.addColorStop(1,tint([175,221,246],[255,43,12],heat))
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle=tint([125,161,186],[8,7,12],dark)
  for(let i=0;i<240;i++){c.globalAlpha=.25*dark;c.beginPath();c.ellipse(i*5+15*Math.sin(seconds*.2),30+65*Math.sin(i*.024)+Math.sin(i*35)*25,100,45+20*Math.sin(i*5),0,0,7);c.fill()}
  c.globalAlpha=1;c.fillStyle=tint([14,68,98],[77,18,25],heat);c.fillRect(0,388,w,h)
  c.fillStyle='rgba(190,227,255,.22)'
  for(let i=0;i<800;i++)c.fillRect((i*137)%1200+12*Math.cos(i+seconds),390+(i*71)%330+3*Math.sin(seconds*2+i),6+i%30,1.2)
  for(let i=-260;i<260;i++){
    let y=432-Math.max(0,245-Math.abs(i)*.69+19*Math.sin(i*.056)+6*Math.cos(i*3)-(145+24*Math.sin(i*.12))*melt)
    c.fillStyle=tint([19,90,124],[168,222,249],.5+.25*Math.cos(i*.055)+.22*Math.sin(i*.56))
    c.fillRect(compact()?859+i*1.16:600+i,y,compact()?2:1,432-y)
  }
 }
}
const compact=()=>canvas.clientWidth<=740?1:0
let perch=(u,melt)=>{
 const i=Math.round((u-.5)*520)
 return [compact()?(859+i*1.16)/1200:.5+i/1200,(432-Math.max(0,245-Math.abs(i)*.69+19*Math.sin(i*.056)+6*Math.cos(i*3)-(145+24*Math.sin(i*.12))*melt))/720]
}
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true})
let drawScene=gl?polarRenderer(gl):polarFallback()
const unit=v=>Math.max(0,Math.min(1,v))
let rendered,desired,skyFrame=0,lastSkyTime=0
const birds=$('birds'),ink=birds.getContext('2d')
const flock=[.46,.57,.39,.64,.51].map((u,i)=>({u,dir:i%2?1:-1,delay:[0,.46,1.08,1.58,2.24][i],age:0}))
let seconds=0,launch=null,previous=0,visible=true
function gull(x,y,size,dir,flight,index,landing){
 const c=ink
 c.save();c.translate(x,y);c.scale(dir*size,size)
 function shape(path,color){c.fillStyle=color;c.fill(new Path2D(path))}
 function plumage(top,bottom,colors){
   const g=c.createLinearGradient(0,top,0,bottom)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
   return g
 }
 const white=plumage(-14,-3,['#fffdf3','#dee7ec','#92a7b8','#44586a'])
 const phase=seconds*(11.4+index*.42)+index*2
 const beat=Math.sin(phase)*(.68+.32*Math.cos(seconds*3+index))
 function wing(near){
   c.save();c.translate(0,-8)
   const bend=Math.sin(phase-.62)
   const reach=(near?1:-1)*beat
   const h=reach*13-5,tip=h+(near?1:-1)*bend*15+2
   c.scale(flight*(near?1:.76),flight)
   c.transform(1,0,near?.14:-.22,1,0,0)
   const tone=plumage(Math.min(-1,h-4),Math.max(h+7,2),near?
      ['#dce3e5','#8b9fb1','#495f78']:['#8798a8','#39495c'])
   shape('M 4 0 Q 0 '+(h-2)+' -8 '+(h-1)+' Q -17 '+h+' -29 '+tip+
         ' Q -15 '+(h+6)+' -9 '+(h+5)+' L -4 2Z',tone)
   for(let j=0;j<5;j++){
     const u=.53+.067*j,px=-8-21*u,py=h+(tip-h)*u*u+1.25*j
     shape('M '+px+' '+py+' L '+(-30+j*1.6)+' '+(tip+j*.48)+' L '+(px+3)+' '+(py+1.4)+'Z','#263444')
   }
   c.restore()
 }
 if(flight<.98||landing){
   c.strokeStyle='#b68355';c.lineWidth=.8
   c.stroke(new Path2D('M -2 -6 L -3 -3 L -3 0 h2 M 1 -6 L 0 -3 L 1 0 h2'))
 }
 c.rotate(flight*(landing?.07:-.16))
 if(flight)wing(false)
 shape('M -5 -9 L -17 -11 L -14 -8 L -5 -6Z','#c3ced4')
 shape('M -13 -9 Q -7 -10 2 -11 C 5 -12 4 -16 8 -16 Q 12 -16 11 -12 C 10 -8 9 -4 3 -4 Q -3 -4 -13 -9',white)
 shape('M 10 -14 Q 14 -14 16 -12.6 L 15 -12 L 10 -12.6Z','#d5a049')
 c.fillStyle='#192639';c.beginPath();c.arc(9,-14,.57,0,7);c.fill()
 if(flight<1){
   c.globalAlpha*=1-flight
   shape('M 5 -9 C 2 -13 -7 -10 -16 -11 Q -10 -7 -2 -6 Q 4 -6 5 -9',plumage(-11,-6,['#aabccc','#607890','#3b5067']))
   shape('M -7 -10 L -16 -11 L -11 -9 L -15 -10 L -9 -8Z','#192738')
   c.globalAlpha=1
 }
 if(flight)wing(true)
 c.restore()
}
function drawBirds(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio)
 if(!w||!h)return
 if(birds.width!==Math.round(w*d)||birds.height!==Math.round(h*d)){
  birds.width=Math.round(w*d);birds.height=Math.round(h*d)
 }
 ink.setTransform(d,0,0,d,0,0);ink.clearRect(0,0,w,h)
 flock.forEach((b,i)=>{
   const base=perch(b.u,rendered[2])
   const away=launch!==null||base[1]>=(gl ? .583 : .6)
   const size=Math.min(1.15,w/770+.05,h/690)*(1-.09*(i%3))
   const rest={x:base[0],y:base[1],scale:1,wing:0,dir:b.dir}
   b.pose??=rest
   if(away!==b.away){
     if(away&&b.returning&&b.pose.scale<.02)b.pose={...b.pose,y:-1,wing:1}
     b.away=away
     b.from={...b.pose}
     b.start=seconds
     b.returning=!away&&b.pose.wing>0
     b.distant=b.returning&&(b.pose.y<-.03||b.pose.x<-.03||b.pose.x>1.03)
     if(b.distant)b.from={x:.5+b.dir*(.29+.035*i),y:.14+.033*i,scale:0,wing:1,dir:-b.dir}
   }
   const elapsed=seconds-b.start
   const mix=(a,z,f)=>a+(z-a)*f
   if(away){
     const t=reduced.matches?5:Math.max(0,elapsed-(b.from.wing?0:b.delay))
     b.age=t
     if(!t)b.from=rest
     if(t>3.6){b.pose={...b.from,y:-1,wing:1};return}
     b.pose={x:b.from.x+b.dir*(.04*t+.101*t*t),
       y:b.from.y-(.15+.014*i)*t-.017*t*t-.006*Math.sin(t*12),
       scale:mix(b.from.scale,1,unit(t)),wing:mix(b.from.wing,1,unit(t*5)),dir:b.dir}
   }else if(b.returning&&!reduced.matches){
     const t=unit((elapsed-(b.distant?b.delay:0))/(b.distant?3.1:1.65+i*.12))
     const f=t*t*(3-2*t),arc=Math.sin(Math.PI*t)
     b.pose={x:mix(b.from.x,base[0],f)+b.dir*.045*arc,
       y:mix(b.from.y,base[1],f)-arc*(.077+.007*Math.sin(seconds*11+i)),
       scale:mix(b.from.scale,1,f),wing:unit((1-t)*9),dir:b.from.x>base[0]?-1:1}
     if(t===1){b.returning=false;b.age=0;b.dir=b.pose.dir}
   }else{
     b.age=0;b.pose=rest;b.returning=false
   }
   const p=b.pose
   if(p.scale>.008)gull(w*p.x,h*p.y+1,size*p.scale,p.dir,p.wing,i,b.returning&&p.scale>.9)
 })
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(canvas)
function animateOcean(time){
 requestAnimationFrame(animateOcean)
 if(reduced.matches||document.hidden||!visible||$('modal').open){previous=time;return}
 if(time-previous<31)return
 seconds+=Math.min(.1,(time-previous)/1000);previous=time
 if(!skyFrame)paintScene()
}
requestAnimationFrame(animateOcean)
function preview(){
 if($('sample').offsetWidth){
  const thumb=$('sample')
  for(const layer of [canvas,birds])thumb.getContext('2d').drawImage(layer,0,layer.height*.04,layer.width,layer.height*.68,0,0,thumb.width,thumb.height)
 }
}
new ResizeObserver(preview).observe($('sample'))
function paintScene(){
 if(!rendered)return
 drawScene(...rendered,seconds);drawBirds();preview()
}
function easeScene(time){
 const dt=Math.min(60,Math.max(1,time-lastSkyTime));lastSkyTime=time
 let pending=false
 rendered=rendered.map((v,i)=>{
  const diff=desired[i]-v
  if(Math.abs(diff)<.00035||reduced.matches)return desired[i]
  pending=true
  return v+Math.sign(diff)*Math.min(Math.abs(diff)*(1-Math.exp(-dt/235)),dt*.00065)
 })
 paintScene()
 skyFrame=pending?requestAnimationFrame(easeScene):0
}
function scene(t){
 if(Number(t.toFixed(2))>=state.takeoff)launch??=seconds
 else launch=null
 const warming=unit((t-1.1)/2.42)
 desired=[unit(warming+state.red/100),unit((t-1.86)/1.66+state.dark/100),1.7*unit(warming+state.melt/100)**1.55]
 if(!rendered||reduced.matches){rendered=desired;paintScene()}
 else if(!skyFrame&&rendered.some((x,i)=>x!==desired[i])){lastSkyTime=performance.now();skyFrame=requestAnimationFrame(easeScene)}
}
new ResizeObserver(paintScene).observe(canvas)
canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
canvas.addEventListener('webglcontextrestored',()=>{drawScene=polarRenderer(gl);paintScene()})
