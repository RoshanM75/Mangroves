import{STLExporter as Pe}from"./STLExporter-DtyXQG_B.js";import{c as Ue,s as ze,f as De,d as Re}from"./index-CyAd2VFD.js";import"./three-BPrqCERM.js";import"./rapier-DW2HfIcf.js";var $=Uint8Array,U=Uint16Array,ve=Int32Array,ce=new $([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),ue=new $([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),pe=new $([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Fe=function(r,e){for(var a=new U(31),n=0;n<31;++n)a[n]=e+=1<<r[n-1];for(var l=new ve(a[30]),n=1;n<30;++n)for(var t=a[n];t<a[n+1];++t)l[t]=t-a[n]<<5|n;return{b:a,r:l}},Te=Fe(ce,2),Le=Te.b,le=Te.r;Le[28]=258,le[258]=28;var Ve=Fe(ue,0),de=Ve.r,ie=new U(32768);for(var d=0;d<32768;++d){var B=(d&43690)>>1|(d&21845)<<1;B=(B&52428)>>2|(B&13107)<<2,B=(B&61680)>>4|(B&3855)<<4,ie[d]=((B&65280)>>8|(B&255)<<8)>>1}var K=(function(r,e,a){for(var n=r.length,l=0,t=new U(e);l<n;++l)r[l]&&++t[r[l]-1];var i=new U(e);for(l=1;l<e;++l)i[l]=i[l-1]+t[l-1]<<1;var v;if(a){v=new U(1<<e);var s=15-e;for(l=0;l<n;++l)if(r[l])for(var h=l<<4|r[l],o=e-r[l],f=i[r[l]-1]++<<o,u=f|(1<<o)-1;f<=u;++f)v[ie[f]>>s]=h}else for(v=new U(n),l=0;l<n;++l)r[l]&&(v[l]=ie[i[r[l]-1]++]>>15-r[l]);return v}),N=new $(288);for(var d=0;d<144;++d)N[d]=8;for(var d=144;d<256;++d)N[d]=9;for(var d=256;d<280;++d)N[d]=7;for(var d=280;d<288;++d)N[d]=8;var j=new $(32);for(var d=0;d<32;++d)j[d]=5;var We=K(N,9,0),be=K(j,5,0),ke=function(r){return(r+7)/8|0},Ce=function(r,e,a){return(a==null||a>r.length)&&(a=r.length),new $(r.subarray(e,a))},qe=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],_=function(r,e,a){var n=new Error(e||qe[r]);if(n.code=r,Error.captureStackTrace&&Error.captureStackTrace(n,_),!a)throw n;return n},b=function(r,e,a){a<<=e&7;var n=e/8|0;r[n]|=a,r[n+1]|=a>>8},Y=function(r,e,a){a<<=e&7;var n=e/8|0;r[n]|=a,r[n+1]|=a>>8,r[n+2]|=a>>16},te=function(r,e){for(var a=[],n=0;n<r.length;++n)r[n]&&a.push({s:n,f:r[n]});var l=a.length,t=a.slice();if(!l)return{t:$e,l:0};if(l==1){var i=new $(a[0].s+1);return i[a[0].s]=1,{t:i,l:1}}a.sort(function(M,G){return M.f-G.f}),a.push({s:-1,f:25001});var v=a[0],s=a[1],h=0,o=1,f=2;for(a[0]={s:-1,f:v.f+s.f,l:v,r:s};o!=l-1;)v=a[a[h].f<a[f].f?h++:f++],s=a[h!=o&&a[h].f<a[f].f?h++:f++],a[o++]={s:-1,f:v.f+s.f,l:v,r:s};for(var u=t[0].s,n=1;n<l;++n)t[n].s>u&&(u=t[n].s);var p=new U(u+1),y=oe(a[o-1],p,0);if(y>e){var n=0,g=0,T=y-e,w=1<<T;for(t.sort(function(G,F){return p[F.s]-p[G.s]||G.f-F.f});n<l;++n){var x=t[n].s;if(p[x]>e)g+=w-(1<<y-p[x]),p[x]=e;else break}for(g>>=T;g>0;){var I=t[n].s;p[I]<e?g-=1<<e-p[I]++-1:++n}for(;n>=0&&g;--n){var S=t[n].s;p[S]==e&&(--p[S],++g)}y=e}return{t:new $(p),l:y}},oe=function(r,e,a){return r.s==-1?Math.max(oe(r.l,e,a+1),oe(r.r,e,a+1)):e[r.s]=a},ye=function(r){for(var e=r.length;e&&!r[--e];);for(var a=new U(++e),n=0,l=r[0],t=1,i=function(s){a[n++]=s},v=1;v<=e;++v)if(r[v]==l&&v!=e)++t;else{if(!l&&t>2){for(;t>138;t-=138)i(32754);t>2&&(i(t>10?t-11<<5|28690:t-3<<5|12305),t=0)}else if(t>3){for(i(l),--t;t>6;t-=6)i(8304);t>2&&(i(t-3<<5|8208),t=0)}for(;t--;)i(l);t=1,l=r[v]}return{c:a.subarray(0,n),n:e}},J=function(r,e){for(var a=0,n=0;n<e.length;++n)a+=r[n]*e[n];return a},Ae=function(r,e,a){var n=a.length,l=ke(e+2);r[l]=n&255,r[l+1]=n>>8,r[l+2]=r[l]^255,r[l+3]=r[l+1]^255;for(var t=0;t<n;++t)r[l+t+4]=a[t];return(l+4+n)*8},Se=function(r,e,a,n,l,t,i,v,s,h,o){b(e,o++,a),++l[256];for(var f=te(l,15),u=f.t,p=f.l,y=te(t,15),g=y.t,T=y.l,w=ye(u),x=w.c,I=w.n,S=ye(g),M=S.c,G=S.n,F=new U(19),m=0;m<x.length;++m)++F[x[m]&31];for(var m=0;m<M.length;++m)++F[M[m]&31];for(var c=te(F,7),E=c.t,O=c.l,P=19;P>4&&!E[pe[P-1]];--P);var H=h+5<<3,z=J(l,N)+J(t,j)+i,D=J(l,u)+J(t,g)+i+14+3*P+J(F,E)+2*F[16]+3*F[17]+7*F[18];if(s>=0&&H<=z&&H<=D)return Ae(e,o,r.subarray(s,s+h));var L,k,R,q;if(b(e,o,1+(D<z)),o+=2,D<z){L=K(u,p,0),k=u,R=K(g,T,0),q=g;var ee=K(E,O,0);b(e,o,I-257),b(e,o+5,G-1),b(e,o+10,P-4),o+=14;for(var m=0;m<P;++m)b(e,o+3*m,E[pe[m]]);o+=3*P;for(var V=[x,M],X=0;X<2;++X)for(var Z=V[X],m=0;m<Z.length;++m){var W=Z[m]&31;b(e,o,ee[W]),o+=E[W],W>15&&(b(e,o,Z[m]>>5&127),o+=Z[m]>>12)}}else L=We,k=N,R=be,q=j;for(var m=0;m<v;++m){var A=n[m];if(A>255){var W=A>>18&31;Y(e,o,L[W+257]),o+=k[W+257],W>7&&(b(e,o,A>>23&31),o+=ce[W]);var Q=A&31;Y(e,o,R[Q]),o+=q[Q],Q>3&&(Y(e,o,A>>5&8191),o+=ue[Q])}else Y(e,o,L[A]),o+=k[A]}return Y(e,o,L[256]),o+k[256]},Be=new ve([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),$e=new $(0),Ne=function(r,e,a,n,l,t){var i=t.z||r.length,v=new $(n+i+5*(1+Math.ceil(i/7e3))+l),s=v.subarray(n,v.length-l),h=t.l,o=(t.r||0)&7;if(e){o&&(s[0]=t.r>>3);for(var f=Be[e-1],u=f>>13,p=f&8191,y=(1<<a)-1,g=t.p||new U(32768),T=t.h||new U(y+1),w=Math.ceil(a/3),x=2*w,I=function(ne){return(r[ne]^r[ne+1]<<w^r[ne+2]<<x)&y},S=new ve(25e3),M=new U(288),G=new U(32),F=0,m=0,c=t.i||0,E=0,O=t.w||0,P=0;c+2<i;++c){var H=I(c),z=c&32767,D=T[H];if(g[z]=D,T[H]=z,O<=c){var L=i-c;if((F>7e3||E>24576)&&(L>423||!h)){o=Se(r,s,0,S,M,G,m,E,P,c-P,o),E=F=m=0,P=c;for(var k=0;k<286;++k)M[k]=0;for(var k=0;k<30;++k)G[k]=0}var R=2,q=0,ee=p,V=z-D&32767;if(L>2&&H==I(c-V))for(var X=Math.min(u,L)-1,Z=Math.min(32767,c),W=Math.min(258,L);V<=Z&&--ee&&z!=D;){if(r[c+R]==r[c+R-V]){for(var A=0;A<W&&r[c+A]==r[c+A-V];++A);if(A>R){if(R=A,q=V,A>X)break;for(var Q=Math.min(V,A-2),he=0,k=0;k<Q;++k){var re=c-V+k&32767,Ee=g[re],me=re-Ee&32767;me>he&&(he=me,D=re)}}}z=D,D=g[z],V+=z-D&32767}if(q){S[E++]=268435456|le[R]<<18|de[q];var ge=le[R]&31,we=de[q]&31;m+=ce[ge]+ue[we],++M[257+ge],++G[we],O=c+R,++F}else S[E++]=r[c],++M[r[c]]}}for(c=Math.max(c,O);c<i;++c)S[E++]=r[c],++M[r[c]];o=Se(r,s,h,S,M,G,m,E,P,c-P,o),h||(t.r=o&7|s[o/8|0]<<3,o-=7,t.h=T,t.p=g,t.i=c,t.w=O)}else{for(var c=t.w||0;c<i+h;c+=65535){var ae=c+65535;ae>=i&&(s[o/8|0]=h,ae=i),o=Ae(s,o+1,r.subarray(c,ae))}t.i=i}return Ce(v,0,n+ke(o)+l)},Oe=(function(){for(var r=new Int32Array(256),e=0;e<256;++e){for(var a=e,n=9;--n;)a=(a&1&&-306674912)^a>>>1;r[e]=a}return r})(),He=function(){var r=-1;return{p:function(e){for(var a=r,n=0;n<e.length;++n)a=Oe[a&255^e[n]]^a>>>8;r=a},d:function(){return~r}}},Ze=function(r,e,a,n,l){if(!l&&(l={l:1},e.dictionary)){var t=e.dictionary.subarray(-32768),i=new $(t.length+r.length);i.set(t),i.set(r,t.length),r=i,l.w=t.length}return Ne(r,e.level==null?6:e.level,e.mem==null?l.l?Math.ceil(Math.max(8,Math.min(13,Math.log(r.length)))*1.5):20:12+e.mem,a,n,l)},Ie=function(r,e){var a={};for(var n in r)a[n]=r[n];for(var n in e)a[n]=e[n];return a},C=function(r,e,a){for(;a;++e)r[e]=a,a>>>=8};function Qe(r,e){return Ze(r,e||{},0,0)}var Ge=function(r,e,a,n){for(var l in r){var t=r[l],i=e+l,v=n;Array.isArray(t)&&(v=Ie(n,t[1]),t=t[0]),t instanceof $?a[i]=[t,v]:(a[i+="/"]=[new $(0),v],Ge(t,i,a,n))}},xe=typeof TextEncoder<"u"&&new TextEncoder,Xe=typeof TextDecoder<"u"&&new TextDecoder,Ye=0;try{Xe.decode($e,{stream:!0}),Ye=1}catch{}function se(r,e){var a;if(xe)return xe.encode(r);for(var n=r.length,l=new $(r.length+(r.length>>1)),t=0,i=function(h){l[t++]=h},a=0;a<n;++a){if(t+5>l.length){var v=new $(t+8+(n-a<<1));v.set(l),l=v}var s=r.charCodeAt(a);s<128||e?i(s):s<2048?(i(192|s>>6),i(128|s&63)):s>55295&&s<57344?(s=65536+(s&1047552)|r.charCodeAt(++a)&1023,i(240|s>>18),i(128|s>>12&63),i(128|s>>6&63),i(128|s&63)):(i(224|s>>12),i(128|s>>6&63),i(128|s&63))}return Ce(l,0,t)}var fe=function(r){var e=0;if(r)for(var a in r){var n=r[a].length;n>65535&&_(9),e+=n+4}return e},Me=function(r,e,a,n,l,t,i,v){var s=n.length,h=a.extra,o=v&&v.length,f=fe(h);C(r,e,i!=null?33639248:67324752),e+=4,i!=null&&(r[e++]=20,r[e++]=a.os),r[e]=20,e+=2,r[e++]=a.flag<<1|(t<0&&8),r[e++]=l&&8,r[e++]=a.compression&255,r[e++]=a.compression>>8;var u=new Date(a.mtime==null?Date.now():a.mtime),p=u.getFullYear()-1980;if((p<0||p>119)&&_(10),C(r,e,p<<25|u.getMonth()+1<<21|u.getDate()<<16|u.getHours()<<11|u.getMinutes()<<5|u.getSeconds()>>1),e+=4,t!=-1&&(C(r,e,a.crc),C(r,e+4,t<0?-t-2:t),C(r,e+8,a.size)),C(r,e+12,s),C(r,e+14,f),e+=16,i!=null&&(C(r,e,o),C(r,e+6,a.attrs),C(r,e+10,i),e+=14),r.set(n,e),e+=s,f)for(var y in h){var g=h[y],T=g.length;C(r,e,+y),C(r,e+2,T),r.set(g,e+4),e+=4+T}return o&&(r.set(v,e),e+=o),e},Je=function(r,e,a,n,l){C(r,e,101010256),C(r,e+8,a),C(r,e+10,a),C(r,e+12,n),C(r,e+16,l)};function Ke(r,e){e||(e={});var a={},n=[];Ge(r,"",a,e);var l=0,t=0;for(var i in a){var v=a[i],s=v[0],h=v[1],o=h.level==0?0:8,f=se(i),u=f.length,p=h.comment,y=p&&se(p),g=y&&y.length,T=fe(h.extra);u>65535&&_(11);var w=o?Qe(s,h):s,x=w.length,I=He();I.p(s),n.push(Ie(h,{size:s.length,crc:I.d(),c:w,f,m:y,u:u!=i.length||y&&p.length!=g,o:l,compression:o})),l+=30+u+T+x,t+=76+2*(u+T)+(g||0)+x}for(var S=new $(t+22),M=l,G=t-l,F=0;F<n.length;++F){var f=n[F];Me(S,f.o,f,f.f,f.u,f.c.length);var m=30+f.f.length+fe(f.extra);S.set(f.c,f.o+m),Me(S,l,f,f.f,f.u,f.c.length,f.o,f.m),l+=16+m+(f.m?f.m.length:0)}return Je(S,l,n.length,G,M),S}function ar({p:r,env:e,model:a,design:n,d:l,parts:t}){const i={};function v(w,x){i[w]=se(x)}function s(w,x,I="dictionary"){v(w,`FoamFile
{
 version 2.0;
 format ascii;
 class `+I+`;
 object `+w.split("/").pop()+`;
}
`+x+`
`)}const h=e.water-e.scour*.01;if(h<.05||h>3||!e.velocity)throw Error("Use 0.05–3 m water depth and a nonzero current");const o=Ue(n,r)?ze(l):null,f=De(l,t,o);f.rotation.set(Math.PI/2,(e.direction-90)*Math.PI/180,0,"XYZ"),f.position.z=-e.scour*.01,f.updateMatrixWorld(!0),i["constant/triSurface/shelter.stl"]=new Uint8Array(new Pe().parse(f,{binary:!0}).buffer),o?.dispose(),f.children.forEach(w=>w.material.dispose());const u=Number(h.toFixed(5)),p=[-.55,0,.38].map(w=>"("+w+" 0.001 "+Math.min(u*.45,.12)+")").join(" "),y=Re(r.salinity,r.temp);s("system/controlDict",`application simpleFoam;
startFrom startTime;
startTime 0;
stopAt endTime;
endTime 400;
deltaT 1;
writeControl timeStep;
writeInterval 100;
writePrecision 9;
runTimeModifiable true;
functions
{
    resistance
    {
        type forces;
        libs ("libforces.so");
        patches ("shelter.*");
        rho rhoInf;
        rhoInf ${y};
        CofR (0 0 0);
        writeControl timeStep;
        writeInterval 1;
    }
    stemProbes
    {
        type probes;
        libs ("libsampling.so");
        writeControl timeStep;
        writeInterval 1;
        fields (U p);
        probeLocations (${p});
    }
}`),s("system/blockMeshDict",`scale 1;
vertices
(
 (-1.2 -0.8 0) (2.8 -0.8 0) (2.8 0.8 0) (-1.2 0.8 0)
 (-1.2 -0.8 ${u}) (2.8 -0.8 ${u}) (2.8 0.8 ${u}) (-1.2 0.8 ${u})
);
blocks (hex (0 1 2 3 4 5 6 7) (80 32 ${Math.max(3,Math.ceil(u/.05))}) simpleGrading (1 1 1));
edges ();
boundary (
 inlet { type patch; faces ((0 4 7 3)); }
 outlet { type patch; faces ((1 2 6 5)); }
 bed { type wall; faces ((0 3 2 1)); }
 free { type patch; faces ((4 5 6 7) (0 1 5 4) (2 3 7 6)); }
);
mergePatchPairs ();`),s("system/snappyHexMeshDict",`castellatedMesh true;
snap true;
addLayers false;
geometry { shelter.stl { type triSurfaceMesh; name shelter; } }
castellatedMeshControls {
 maxLocalCells 900000;
 maxGlobalCells 1800000;
 minRefinementCells 0;
 nCellsBetweenLevels 3;
 features ();
 refinementSurfaces { shelter { level (4 4); patchInfo { type wall; } } }
 resolveFeatureAngle 30;
 refinementRegions {}
 locationInMesh (-0.923 0.271 ${u*.417});
 allowFreeStandingZoneFaces true;
}
snapControls {
 nSmoothPatch 3;
 tolerance 1.5;
 nSolveIter 30;
 nRelaxIter 5;
 nFeatureSnapIter 6;
 implicitFeatureSnap true;
 explicitFeatureSnap false;
 multiRegionFeatureSnap false;
}
addLayersControls { relativeSizes true; layers {}; }
meshQualityControls
{
 #includeEtc "caseDicts/mesh/generation/meshQualityDict.cfg"
 maxBoundarySkewness 3.4;
 maxInternalSkewness 3.4;
}
mergeTolerance 1e-6;`),s("system/fvSchemes",`ddtSchemes { default steadyState; }
gradSchemes { default cellLimited Gauss linear 1; }
divSchemes {
 default none;
 div(phi,U) bounded Gauss upwind;
 div(phi,k) bounded Gauss upwind;
 div(phi,omega) bounded Gauss upwind;
 div((nuEff*dev2(T(grad(U))))) Gauss linear;
}
laplacianSchemes { default Gauss linear limited 0.5; }
interpolationSchemes { default linear; }
snGradSchemes { default limited 0.5; }
wallDist { method meshWave; }`),s("system/fvSolution",`solvers {
 p { solver GAMG; tolerance 1e-7; relTol 0.05; smoother GaussSeidel; }
 "(U|k|omega)" { solver smoothSolver; smoother symGaussSeidel; tolerance 1e-7; relTol 0.05; }
}
SIMPLE { nNonOrthogonalCorrectors 1; }
relaxationFactors { fields { p 0.3; } equations { U 0.65; k 0.6; omega 0.6; } }`),s("constant/transportProperties",`transportModel Newtonian;
nu [0 2 -1 0 0 0 0] 1e-6;`),s("constant/turbulenceProperties",`simulationType RAS;
RAS { RASModel kOmegaSST; turbulence on; printCoeffs on; }`);const g=e.velocity,T=1.5*(g*.05)**2;for(const[w,x,I,S]of[["U","1 -1","("+g+" 0 0)","noSlip"],["p","2 -2","0","zeroGradient"],["k","2 -2",T,"kqRWallFunction"],["omega","0 -1",Math.sqrt(T)/(.09**.25*.012),"omegaWallFunction"],["nut","2 -1",0,"nutkWallFunction"]]){const M="value uniform "+I+";";s("0/"+w,`dimensions [0 ${x} 0 0 0 0];
internalField uniform ${I};
boundaryField {
 inlet { type ${w==="p"?"zeroGradient":w==="nut"?"calculated":"fixedValue"}; ${M} }
 outlet { type ${w==="p"?"fixedValue":w==="nut"?"calculated":"zeroGradient"}; ${M} }
 "(bed|shelter.*)" { type ${S}; ${M} }
 free { type slip; }
}`,w==="U"?"volVectorField":"volScalarField")}return v("README.txt",`Mangrove Lab | steady channel screening case
Use an OpenCFD v1912 shell in the extracted directory.
1. blockMesh
2. snappyHexMesh -overwrite
3. checkMesh
4. Inspect the mesh, especially web thickness, openings, solid connections and probe locations. Refine as required.
5. simpleFoam
6. Inspect postProcessing/resistance and postProcessing/stemProbes. Verify residuals, mass balance, y+, domain independence and grid convergence.

STL is in metres. Z points up. X follows a current toward ${e.direction} degrees at ${g} m/s. Flat no-slip bed, ${u} m rigid lid, slip sides, 5% inlet turbulence and 12 mm turbulence length. Water kinematic viscosity is fixed at 1e-6 m2/s. Pressure is kinematic. The probes sample upstream, near the stem axis and in the wake. Velocities at the nominal stem exclude the plant itself.
This template resolves explicit openings. The remaining material is treated as impermeable. No waves, bed slope, debris, moving structure, growth or free-surface effects. Validate against flume tests. Cases with too little depth, thin or disconnected parts may need manual remeshing.`),Ke(i)}export{ar as openFoamCase};
