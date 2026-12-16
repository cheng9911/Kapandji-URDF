import{A as q,Aa as Ot,B as Re,Ba as ke,C as Z,Ca as He,F as nt,J as zt,K as Ue,L as ze,P as dt,a as Le,b as se,c as Ce,d as Ve,ea as Oe,v as rt,ya as J,z as M}from"./chunk-TFOUS6EN.js";import{a as qe}from"./chunk-ATKSO7TY.js";import"./chunk-WOT6VMZA.js";var Ge=Math.pow(2,-24),kt=Symbol("SKIP_GENERATION");function Rn(n){return n.index?n.index.count:n.attributes.position.count}function it(n){return Rn(n)/3}function Un(n,e=ArrayBuffer){return n>65535?new Uint32Array(new e(4*n)):new Uint16Array(new e(2*n))}function Xe(n,e){if(!n.index){let t=n.attributes.position.count,i=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,r=Un(t,i);n.setIndex(new zt(r,1));for(let a=0;a<t;a++)r[a]=a}}function ce(n,e){let t=it(n),i=e||n.drawRange,r=i.start/3,a=(i.start+i.count)/3,o=Math.max(0,r),s=Math.min(t,a)-o;return[{offset:Math.floor(o),count:Math.floor(s)}]}function ae(n,e){if(!n.groups||!n.groups.length)return ce(n,e);let t=[],i=new Set,r=e||n.drawRange,a=r.start/3,o=(r.start+r.count)/3;for(let c of n.groups){let p=c.start/3,f=(c.start+c.count)/3;i.add(Math.max(a,p)),i.add(Math.min(o,f))}let s=Array.from(i.values()).sort((c,p)=>c-p);for(let c=0;c<s.length-1;c++){let p=s[c],f=s[c+1];t.push({offset:Math.floor(p),count:Math.floor(f-p)})}return t}function je(n,e){let t=it(n),i=ae(n,e).sort((o,s)=>o.offset-s.offset),r=i[i.length-1];r.count=Math.min(t-r.offset,r.count);let a=0;return i.forEach(({count:o})=>a+=o),t!==a}function Ht(n,e,t,i,r){let a=1/0,o=1/0,s=1/0,c=-1/0,p=-1/0,f=-1/0,u=1/0,l=1/0,m=1/0,A=-1/0,b=-1/0,y=-1/0;for(let d=e*6,x=(e+t)*6;d<x;d+=6){let h=n[d+0],w=n[d+1],T=h-w,g=h+w;T<a&&(a=T),g>c&&(c=g),h<u&&(u=h),h>A&&(A=h);let B=n[d+2],_=n[d+3],P=B-_,S=B+_;P<o&&(o=P),S>p&&(p=S),B<l&&(l=B),B>b&&(b=B);let E=n[d+4],v=n[d+5],D=E-v,I=E+v;D<s&&(s=D),I>f&&(f=I),E<m&&(m=E),E>y&&(y=E)}i[0]=a,i[1]=o,i[2]=s,i[3]=c,i[4]=p,i[5]=f,r[0]=u,r[1]=l,r[2]=m,r[3]=A,r[4]=b,r[5]=y}function Ye(n,e=null,t=null,i=null){let r=n.attributes.position,a=n.index?n.index.array:null,o=it(n),s=r.normalized,c;e===null?(c=new Float32Array(o*6),t=0,i=o):(c=e,t=t||0,i=i||o);let p=r.array,f=r.offset||0,u=3;r.isInterleavedBufferAttribute&&(u=r.data.stride);let l=["getX","getY","getZ"];for(let m=t;m<t+i;m++){let A=m*3,b=m*6,y=A+0,d=A+1,x=A+2;a&&(y=a[y],d=a[d],x=a[x]),s||(y=y*u+f,d=d*u+f,x=x*u+f);for(let h=0;h<3;h++){let w,T,g;s?(w=r[l[h]](y),T=r[l[h]](d),g=r[l[h]](x)):(w=p[y+h],T=p[d+h],g=p[x+h]);let B=w;T<B&&(B=T),g<B&&(B=g);let _=w;T>_&&(_=T),g>_&&(_=g);let P=(_-B)/2,S=h*2;c[b+S+0]=B+P,c[b+S+1]=P+(Math.abs(B)+P)*Ge}}return c}function C(n,e,t){return t.min.x=e[n],t.min.y=e[n+1],t.min.z=e[n+2],t.max.x=e[n+3],t.max.y=e[n+4],t.max.z=e[n+5],t}function le(n){let e=-1,t=-1/0;for(let i=0;i<3;i++){let r=n[i+3]-n[i];r>t&&(t=r,e=i)}return e}function fe(n,e){e.set(n)}function ue(n,e,t){let i,r;for(let a=0;a<3;a++){let o=a+3;i=n[a],r=e[a],t[a]=i<r?i:r,i=n[o],r=e[o],t[o]=i>r?i:r}}function _t(n,e,t){for(let i=0;i<3;i++){let r=e[n+2*i],a=e[n+2*i+1],o=r-a,s=r+a;o<t[i]&&(t[i]=o),s>t[i+3]&&(t[i+3]=s)}}function xt(n){let e=n[3]-n[0],t=n[4]-n[1],i=n[5]-n[2];return 2*(e*t+t*i+i*e)}var ot=32,On=(n,e)=>n.candidate-e.candidate,st=new Array(ot).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),qt=new Float32Array(6);function We(n,e,t,i,r,a){let o=-1,s=0;if(a===0)o=le(e),o!==-1&&(s=(e[o]+e[o+3])/2);else if(a===1)o=le(n),o!==-1&&(s=kn(t,i,r,o));else if(a===2){let c=xt(n),p=1.25*r,f=i*6,u=(i+r)*6;for(let l=0;l<3;l++){let m=e[l],y=(e[l+3]-m)/ot;if(r<ot/4){let d=[...st];d.length=r;let x=0;for(let w=f;w<u;w+=6,x++){let T=d[x];T.candidate=t[w+2*l],T.count=0;let{bounds:g,leftCacheBounds:B,rightCacheBounds:_}=T;for(let P=0;P<3;P++)_[P]=1/0,_[P+3]=-1/0,B[P]=1/0,B[P+3]=-1/0,g[P]=1/0,g[P+3]=-1/0;_t(w,t,g)}d.sort(On);let h=r;for(let w=0;w<h;w++){let T=d[w];for(;w+1<h&&d[w+1].candidate===T.candidate;)d.splice(w+1,1),h--}for(let w=f;w<u;w+=6){let T=t[w+2*l];for(let g=0;g<h;g++){let B=d[g];T>=B.candidate?_t(w,t,B.rightCacheBounds):(_t(w,t,B.leftCacheBounds),B.count++)}}for(let w=0;w<h;w++){let T=d[w],g=T.count,B=r-T.count,_=T.leftCacheBounds,P=T.rightCacheBounds,S=0;g!==0&&(S=xt(_)/c);let E=0;B!==0&&(E=xt(P)/c);let v=1+1.25*(S*g+E*B);v<p&&(o=l,p=v,s=T.candidate)}}else{for(let h=0;h<ot;h++){let w=st[h];w.count=0,w.candidate=m+y+h*y;let T=w.bounds;for(let g=0;g<3;g++)T[g]=1/0,T[g+3]=-1/0}for(let h=f;h<u;h+=6){let g=~~((t[h+2*l]-m)/y);g>=ot&&(g=ot-1);let B=st[g];B.count++,_t(h,t,B.bounds)}let d=st[ot-1];fe(d.bounds,d.rightCacheBounds);for(let h=ot-2;h>=0;h--){let w=st[h],T=st[h+1];ue(w.bounds,T.rightCacheBounds,w.rightCacheBounds)}let x=0;for(let h=0;h<ot-1;h++){let w=st[h],T=w.count,g=w.bounds,_=st[h+1].rightCacheBounds;T!==0&&(x===0?fe(g,qt):ue(g,qt,qt)),x+=T;let P=0,S=0;x!==0&&(P=xt(qt)/c);let E=r-x;E!==0&&(S=xt(_)/c);let v=1+1.25*(P*x+S*E);v<p&&(o=l,p=v,s=w.candidate)}}}}else console.warn(`MeshBVH: Invalid build strategy value ${a} used.`);return{axis:o,pos:s}}function kn(n,e,t,i){let r=0;for(let a=e,o=e+t;a<o;a++)r+=n[a*6+i*2];return r/t}var yt=class{constructor(){this.boundingData=new Float32Array(6)}};function $e(n,e,t,i,r,a){let o=i,s=i+r-1,c=a.pos,p=a.axis*2;for(;;){for(;o<=s&&t[o*6+p]<c;)o++;for(;o<=s&&t[s*6+p]>=c;)s--;if(o<s){for(let f=0;f<3;f++){let u=e[o*3+f];e[o*3+f]=e[s*3+f],e[s*3+f]=u}for(let f=0;f<6;f++){let u=t[o*6+f];t[o*6+f]=t[s*6+f],t[s*6+f]=u}o++,s--}else return o}}function Je(n,e,t,i,r,a){let o=i,s=i+r-1,c=a.pos,p=a.axis*2;for(;;){for(;o<=s&&t[o*6+p]<c;)o++;for(;o<=s&&t[s*6+p]>=c;)s--;if(o<s){let f=n[o];n[o]=n[s],n[s]=f;for(let u=0;u<6;u++){let l=t[o*6+u];t[o*6+u]=t[s*6+u],t[s*6+u]=l}o++,s--}else return o}}function R(n,e){return e[n+15]===65535}function k(n,e){return e[n+6]}function H(n,e){return e[n+14]}function G(n){return n+8}function X(n,e){return e[n+6]}function Gt(n,e){return e[n+7]}var Qe,St,Xt,tn,Hn=Math.pow(2,32);function jt(n){return"count"in n?1:1+jt(n.left)+jt(n.right)}function en(n,e,t){return Qe=new Float32Array(t),St=new Uint32Array(t),Xt=new Uint16Array(t),tn=new Uint8Array(t),pe(n,e)}function pe(n,e){let t=n/4,i=n/2,r="count"in e,a=e.boundingData;for(let o=0;o<6;o++)Qe[t+o]=a[o];if(r)if(e.buffer){let o=e.buffer;tn.set(new Uint8Array(o),n);for(let s=n,c=n+o.byteLength;s<c;s+=32){let p=s/2;R(p,Xt)||(St[s/4+6]+=t)}return n+o.byteLength}else{let o=e.offset,s=e.count;return St[t+6]=o,Xt[i+14]=s,Xt[i+15]=65535,n+32}else{let o=e.left,s=e.right,c=e.splitAxis,p;if(p=pe(n+32,o),p/4>Hn)throw new Error("MeshBVH: Cannot store child pointer greater than 32 bits.");return St[t+6]=p/4,p=pe(p,s),St[t+7]=c,p}}function qn(n,e){let t=(n.index?n.index.count:n.attributes.position.count)/3,i=t>2**16,r=i?4:2,a=e?new SharedArrayBuffer(t*r):new ArrayBuffer(t*r),o=i?new Uint32Array(a):new Uint16Array(a);for(let s=0,c=o.length;s<c;s++)o[s]=s;return o}function Gn(n,e,t,i,r){let{maxDepth:a,verbose:o,maxLeafTris:s,strategy:c,onProgress:p,indirect:f}=r,u=n._indirectBuffer,l=n.geometry,m=l.index?l.index.array:null,A=f?Je:$e,b=it(l),y=new Float32Array(6),d=!1,x=new yt;return Ht(e,t,i,x.boundingData,y),w(x,t,i,y),x;function h(T){p&&p(T/b)}function w(T,g,B,_=null,P=0){if(!d&&P>=a&&(d=!0,o&&(console.warn(`MeshBVH: Max depth of ${a} reached when generating BVH. Consider increasing maxDepth.`),console.warn(l))),B<=s||P>=a)return h(g+B),T.offset=g,T.count=B,T;let S=We(T.boundingData,_,e,g,B,c);if(S.axis===-1)return h(g+B),T.offset=g,T.count=B,T;let E=A(u,m,e,g,B,S);if(E===g||E===g+B)h(g+B),T.offset=g,T.count=B;else{T.splitAxis=S.axis;let v=new yt,D=g,I=E-g;T.left=v,Ht(e,D,I,v.boundingData,y),w(v,D,I,y,P+1);let N=new yt,L=E,j=B-I;T.right=N,Ht(e,L,j,N.boundingData,y),w(N,L,j,y,P+1)}return T}}function nn(n,e){let t=n.geometry;e.indirect&&(n._indirectBuffer=qn(t,e.useSharedArrayBuffer),je(t,e.range)&&!e.verbose&&console.warn('MeshBVH: Provided geometry contains groups or a range that do not fully span the vertex contents while using the "indirect" option. BVH may incorrectly report intersections on unrendered portions of the geometry.')),n._indirectBuffer||Xe(t,e);let i=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,r=Ye(t),a=e.indirect?ce(t,e.range):ae(t,e.range);n._roots=a.map(o=>{let s=Gn(n,r,o.offset,o.count,e),c=jt(s),p=new i(32*c);return en(0,s,p),p})}var $=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let i=1/0,r=-1/0;for(let a=0,o=e.length;a<o;a++){let c=e[a][t];i=c<i?c:i,r=c>r?c:r}this.min=i,this.max=r}setFromPoints(e,t){let i=1/0,r=-1/0;for(let a=0,o=t.length;a<o;a++){let s=t[a],c=e.dot(s);i=c<i?c:i,r=c>r?c:r}this.min=i,this.max=r}isSeparated(e){return this.min>e.max||e.min>this.max}};$.prototype.setFromBox=(function(){let n=new M;return function(t,i){let r=i.min,a=i.max,o=1/0,s=-1/0;for(let c=0;c<=1;c++)for(let p=0;p<=1;p++)for(let f=0;f<=1;f++){n.x=r.x*c+a.x*(1-c),n.y=r.y*p+a.y*(1-p),n.z=r.z*f+a.z*(1-f);let u=t.dot(n);o=Math.min(u,o),s=Math.max(u,s)}this.min=o,this.max=s}})();var zi=(function(){let n=new $;return function(t,i){let r=t.points,a=t.satAxes,o=t.satBounds,s=i.points,c=i.satAxes,p=i.satBounds;for(let f=0;f<3;f++){let u=o[f],l=a[f];if(n.setFromPoints(l,s),u.isSeparated(n))return!1}for(let f=0;f<3;f++){let u=p[f],l=c[f];if(n.setFromPoints(l,r),u.isSeparated(n))return!1}}})();var Xn=(function(){let n=new M,e=new M,t=new M;return function(r,a,o){let s=r.start,c=n,p=a.start,f=e;t.subVectors(s,p),n.subVectors(r.end,r.start),e.subVectors(a.end,a.start);let u=t.dot(f),l=f.dot(c),m=f.dot(f),A=t.dot(c),y=c.dot(c)*m-l*l,d,x;y!==0?d=(u*l-A*m)/y:d=0,x=(u+d*l)/m,o.x=d,o.y=x}})(),Dt=(function(){let n=new rt,e=new M,t=new M;return function(r,a,o,s){Xn(r,a,n);let c=n.x,p=n.y;if(c>=0&&c<=1&&p>=0&&p<=1){r.at(c,o),a.at(p,s);return}else if(c>=0&&c<=1){p<0?a.at(0,s):a.at(1,s),r.closestPointToPoint(s,!0,o);return}else if(p>=0&&p<=1){c<0?r.at(0,o):r.at(1,o),a.closestPointToPoint(o,!0,s);return}else{let f;c<0?f=r.start:f=r.end;let u;p<0?u=a.start:u=a.end;let l=e,m=t;if(r.closestPointToPoint(u,!0,e),a.closestPointToPoint(f,!0,t),l.distanceToSquared(u)<=m.distanceToSquared(f)){o.copy(l),s.copy(u);return}else{o.copy(f),s.copy(m);return}}}})(),on=(function(){let n=new M,e=new M,t=new dt,i=new J;return function(a,o){let{radius:s,center:c}=a,{a:p,b:f,c:u}=o;if(i.start=p,i.end=f,i.closestPointToPoint(c,!0,n).distanceTo(c)<=s||(i.start=p,i.end=u,i.closestPointToPoint(c,!0,n).distanceTo(c)<=s)||(i.start=f,i.end=u,i.closestPointToPoint(c,!0,n).distanceTo(c)<=s))return!0;let b=o.getPlane(t);if(Math.abs(b.distanceToPoint(c))<=s){let d=b.projectPoint(c,e);if(o.containsPoint(d))return!0}return!1}})();var jn=1e-15;function me(n){return Math.abs(n)<jn}var Y=class extends nt{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new M),this.satBounds=new Array(4).fill().map(()=>new $),this.points=[this.a,this.b,this.c],this.sphere=new Re,this.plane=new dt,this.needsUpdate=!0}intersectsSphere(e){return on(e,this)}update(){let e=this.a,t=this.b,i=this.c,r=this.points,a=this.satAxes,o=this.satBounds,s=a[0],c=o[0];this.getNormal(s),c.setFromPoints(s,r);let p=a[1],f=o[1];p.subVectors(e,t),f.setFromPoints(p,r);let u=a[2],l=o[2];u.subVectors(t,i),l.setFromPoints(u,r);let m=a[3],A=o[3];m.subVectors(i,e),A.setFromPoints(m,r),this.sphere.setFromPoints(this.points),this.plane.setFromNormalAndCoplanarPoint(s,e),this.needsUpdate=!1}};Y.prototype.closestPointToSegment=(function(){let n=new M,e=new M,t=new J;return function(r,a=null,o=null){let{start:s,end:c}=r,p=this.points,f,u=1/0;for(let l=0;l<3;l++){let m=(l+1)%3;t.start.copy(p[l]),t.end.copy(p[m]),Dt(t,r,n,e),f=n.distanceToSquared(e),f<u&&(u=f,a&&a.copy(n),o&&o.copy(e))}return this.closestPointToPoint(s,n),f=s.distanceToSquared(n),f<u&&(u=f,a&&a.copy(n),o&&o.copy(s)),this.closestPointToPoint(c,n),f=c.distanceToSquared(n),f<u&&(u=f,a&&a.copy(n),o&&o.copy(c)),Math.sqrt(u)}})();Y.prototype.intersectsTriangle=(function(){let n=new Y,e=new Array(3),t=new Array(3),i=new $,r=new $,a=new M,o=new M,s=new M,c=new M,p=new M,f=new J,u=new J,l=new J,m=new M;function A(b,y,d){let x=b.points,h=0,w=-1;for(let T=0;T<3;T++){let{start:g,end:B}=f;g.copy(x[T]),B.copy(x[(T+1)%3]),f.delta(o);let _=me(y.distanceToPoint(g));if(me(y.normal.dot(o))&&_){d.copy(f),h=2;break}let P=y.intersectLine(f,m);if(!P&&_&&m.copy(g),(P||_)&&!me(m.distanceTo(B))){if(h<=1)(h===1?d.start:d.end).copy(m),_&&(w=h);else if(h>=2){(w===1?d.start:d.end).copy(m),h=2;break}if(h++,h===2&&w===-1)break}}return h}return function(y,d=null,x=!1){this.needsUpdate&&this.update(),y.isExtendedTriangle?y.needsUpdate&&y.update():(n.copy(y),n.update(),y=n);let h=this.plane,w=y.plane;if(Math.abs(h.normal.dot(w.normal))>1-1e-10){let T=this.satBounds,g=this.satAxes;t[0]=y.a,t[1]=y.b,t[2]=y.c;for(let P=0;P<4;P++){let S=T[P],E=g[P];if(i.setFromPoints(E,t),S.isSeparated(i))return!1}let B=y.satBounds,_=y.satAxes;e[0]=this.a,e[1]=this.b,e[2]=this.c;for(let P=0;P<4;P++){let S=B[P],E=_[P];if(i.setFromPoints(E,e),S.isSeparated(i))return!1}for(let P=0;P<4;P++){let S=g[P];for(let E=0;E<4;E++){let v=_[E];if(a.crossVectors(S,v),i.setFromPoints(a,e),r.setFromPoints(a,t),i.isSeparated(r))return!1}}return d&&(x||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),d.start.set(0,0,0),d.end.set(0,0,0)),!0}else{let T=A(this,w,u);if(T===1&&y.containsPoint(u.end))return d&&(d.start.copy(u.end),d.end.copy(u.end)),!0;if(T!==2)return!1;let g=A(y,h,l);if(g===1&&this.containsPoint(l.end))return d&&(d.start.copy(l.end),d.end.copy(l.end)),!0;if(g!==2)return!1;if(u.delta(s),l.delta(c),s.dot(c)<0){let D=l.start;l.start=l.end,l.end=D}let B=u.start.dot(s),_=u.end.dot(s),P=l.start.dot(s),S=l.end.dot(s),E=_<P,v=B<S;return B!==S&&P!==_&&E===v?!1:(d&&(p.subVectors(u.start,l.start),p.dot(s)>0?d.start.copy(u.start):d.start.copy(l.start),p.subVectors(u.end,l.end),p.dot(s)<0?d.end.copy(u.end):d.end.copy(l.end)),!0)}}})();Y.prototype.distanceToPoint=(function(){let n=new M;return function(t){return this.closestPointToPoint(t,n),t.distanceTo(n)}})();Y.prototype.distanceToTriangle=(function(){let n=new M,e=new M,t=["a","b","c"],i=new J,r=new J;return function(o,s=null,c=null){let p=s||c?i:null;if(this.intersectsTriangle(o,p))return(s||c)&&(s&&p.getCenter(s),c&&p.getCenter(c)),0;let f=1/0;for(let u=0;u<3;u++){let l,m=t[u],A=o[m];this.closestPointToPoint(A,n),l=A.distanceToSquared(n),l<f&&(f=l,s&&s.copy(n),c&&c.copy(A));let b=this[m];o.closestPointToPoint(b,n),l=b.distanceToSquared(n),l<f&&(f=l,s&&s.copy(b),c&&c.copy(n))}for(let u=0;u<3;u++){let l=t[u],m=t[(u+1)%3];i.set(this[l],this[m]);for(let A=0;A<3;A++){let b=t[A],y=t[(A+1)%3];r.set(o[b],o[y]),Dt(i,r,n,e);let d=n.distanceToSquared(e);d<f&&(f=d,s&&s.copy(n),c&&c.copy(e))}}return Math.sqrt(f)}})();var O=class{constructor(e,t,i){this.isOrientedBox=!0,this.min=new M,this.max=new M,this.matrix=new Z,this.invMatrix=new Z,this.points=new Array(8).fill().map(()=>new M),this.satAxes=new Array(3).fill().map(()=>new M),this.satBounds=new Array(3).fill().map(()=>new $),this.alignedSatBounds=new Array(3).fill().map(()=>new $),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),i&&this.matrix.copy(i)}set(e,t,i){this.min.copy(e),this.max.copy(t),this.matrix.copy(i),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};O.prototype.update=(function(){return function(){let e=this.matrix,t=this.min,i=this.max,r=this.points;for(let p=0;p<=1;p++)for(let f=0;f<=1;f++)for(let u=0;u<=1;u++){let l=1*p|2*f|4*u,m=r[l];m.x=p?i.x:t.x,m.y=f?i.y:t.y,m.z=u?i.z:t.z,m.applyMatrix4(e)}let a=this.satBounds,o=this.satAxes,s=r[0];for(let p=0;p<3;p++){let f=o[p],u=a[p],l=1<<p,m=r[l];f.subVectors(s,m),u.setFromPoints(f,r)}let c=this.alignedSatBounds;c[0].setFromPointsField(r,"x"),c[1].setFromPointsField(r,"y"),c[2].setFromPointsField(r,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();O.prototype.intersectsBox=(function(){let n=new $;return function(t){this.needsUpdate&&this.update();let i=t.min,r=t.max,a=this.satBounds,o=this.satAxes,s=this.alignedSatBounds;if(n.min=i.x,n.max=r.x,s[0].isSeparated(n)||(n.min=i.y,n.max=r.y,s[1].isSeparated(n))||(n.min=i.z,n.max=r.z,s[2].isSeparated(n)))return!1;for(let c=0;c<3;c++){let p=o[c],f=a[c];if(n.setFromBox(p,t),f.isSeparated(n))return!1}return!0}})();O.prototype.intersectsTriangle=(function(){let n=new Y,e=new Array(3),t=new $,i=new $,r=new M;return function(o){this.needsUpdate&&this.update(),o.isExtendedTriangle?o.needsUpdate&&o.update():(n.copy(o),n.update(),o=n);let s=this.satBounds,c=this.satAxes;e[0]=o.a,e[1]=o.b,e[2]=o.c;for(let l=0;l<3;l++){let m=s[l],A=c[l];if(t.setFromPoints(A,e),m.isSeparated(t))return!1}let p=o.satBounds,f=o.satAxes,u=this.points;for(let l=0;l<3;l++){let m=p[l],A=f[l];if(t.setFromPoints(A,u),m.isSeparated(t))return!1}for(let l=0;l<3;l++){let m=c[l];for(let A=0;A<4;A++){let b=f[A];if(r.crossVectors(m,b),t.setFromPoints(r,e),i.setFromPoints(r,u),t.isSeparated(i))return!1}}return!0}})();O.prototype.closestPointToPoint=(function(){return function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t}})();O.prototype.distanceToPoint=(function(){let n=new M;return function(t){return this.closestPointToPoint(t,n),t.distanceTo(n)}})();O.prototype.distanceToBox=(function(){let n=["x","y","z"],e=new Array(12).fill().map(()=>new J),t=new Array(12).fill().map(()=>new J),i=new M,r=new M;return function(o,s=0,c=null,p=null){if(this.needsUpdate&&this.update(),this.intersectsBox(o))return(c||p)&&(o.getCenter(r),this.closestPointToPoint(r,i),o.closestPointToPoint(i,r),c&&c.copy(i),p&&p.copy(r)),0;let f=s*s,u=o.min,l=o.max,m=this.points,A=1/0;for(let y=0;y<8;y++){let d=m[y];r.copy(d).clamp(u,l);let x=d.distanceToSquared(r);if(x<A&&(A=x,c&&c.copy(d),p&&p.copy(r),x<f))return Math.sqrt(x)}let b=0;for(let y=0;y<3;y++)for(let d=0;d<=1;d++)for(let x=0;x<=1;x++){let h=(y+1)%3,w=(y+2)%3,T=d<<h|x<<w,g=1<<y|d<<h|x<<w,B=m[T],_=m[g];e[b].set(B,_);let S=n[y],E=n[h],v=n[w],D=t[b],I=D.start,N=D.end;I[S]=u[S],I[E]=d?u[E]:l[E],I[v]=x?u[v]:l[E],N[S]=l[S],N[E]=d?u[E]:l[E],N[v]=x?u[v]:l[E],b++}for(let y=0;y<=1;y++)for(let d=0;d<=1;d++)for(let x=0;x<=1;x++){r.x=y?l.x:u.x,r.y=d?l.y:u.y,r.z=x?l.z:u.z,this.closestPointToPoint(r,i);let h=r.distanceToSquared(i);if(h<A&&(A=h,c&&c.copy(i),p&&p.copy(r),h<f))return Math.sqrt(h)}for(let y=0;y<12;y++){let d=e[y];for(let x=0;x<12;x++){let h=t[x];Dt(d,h,i,r);let w=i.distanceToSquared(r);if(w<A&&(A=w,c&&c.copy(i),p&&p.copy(r),w<f))return Math.sqrt(w)}}return Math.sqrt(A)}})();var ct=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}};var de=class extends ct{constructor(){super(()=>new Y)}},K=new de;var xe=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=i=>{t&&e.push(t),t=i,this.float32Array=new Float32Array(i),this.uint16Array=new Uint16Array(i),this.uint32Array=new Uint32Array(i)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},F=new xe;var at,Tt,ht=[],Zt=new ct(()=>new q);function rn(n,e,t,i,r,a){at=Zt.getPrimitive(),Tt=Zt.getPrimitive(),ht.push(at,Tt),F.setBuffer(n._roots[e]);let o=ye(0,n.geometry,t,i,r,a);F.clearBuffer(),Zt.releasePrimitive(at),Zt.releasePrimitive(Tt),ht.pop(),ht.pop();let s=ht.length;return s>0&&(Tt=ht[s-1],at=ht[s-2]),o}function ye(n,e,t,i,r=null,a=0,o=0){let{float32Array:s,uint16Array:c,uint32Array:p}=F,f=n*2;if(R(f,c)){let l=k(n,p),m=H(f,c);return C(n,s,at),i(l,m,!1,o,a+n,at)}else{let S=function(v){let{uint16Array:D,uint32Array:I}=F,N=v*2;for(;!R(N,D);)v=G(v),N=v*2;return k(v,I)},E=function(v){let{uint16Array:D,uint32Array:I}=F,N=v*2;for(;!R(N,D);)v=X(v,I),N=v*2;return k(v,I)+H(N,D)},l=G(n),m=X(n,p),A=l,b=m,y,d,x,h;if(r&&(x=at,h=Tt,C(A,s,x),C(b,s,h),y=r(x),d=r(h),d<y)){A=m,b=l;let v=y;y=d,d=v,x=h}x||(x=at,C(A,s,x));let w=R(A*2,c),T=t(x,w,y,o+1,a+A),g;if(T===2){let v=S(A),I=E(A)-v;g=i(v,I,!0,o+1,a+A,x)}else g=T&&ye(A,e,t,i,r,a,o+1);if(g)return!0;h=Tt,C(b,s,h);let B=R(b*2,c),_=t(h,B,d,o+1,a+b),P;if(_===2){let v=S(b),I=E(b)-v;P=i(v,I,!0,o+1,a+b,h)}else P=_&&ye(b,e,t,i,r,a,o+1);return!!P}}var Mt=new M,Te=new M;function sn(n,e,t={},i=0,r=1/0){let a=i*i,o=r*r,s=1/0,c=null;if(n.shapecast({boundsTraverseOrder:f=>(Mt.copy(e).clamp(f.min,f.max),Mt.distanceToSquared(e)),intersectsBounds:(f,u,l)=>l<s&&l<o,intersectsTriangle:(f,u)=>{f.closestPointToPoint(e,Mt);let l=e.distanceToSquared(Mt);return l<s&&(Te.copy(Mt),s=l,c=u),l<a}}),s===1/0)return null;let p=Math.sqrt(s);return t.point?t.point.copy(Te):t.point=Te.clone(),t.distance=p,t.faceIndex=c,t}var Zn=parseInt("160")>=169,ft=new M,ut=new M,pt=new M,Kt=new rt,Wt=new rt,$t=new rt,cn=new M,an=new M,ln=new M,It=new M;function Kn(n,e,t,i,r,a,o,s){let c;if(a===Ce?c=n.intersectTriangle(i,t,e,!0,r):c=n.intersectTriangle(e,t,i,a!==Ve,r),c===null)return null;let p=n.origin.distanceTo(r);return p<o||p>s?null:{distance:p,point:r.clone()}}function Wn(n,e,t,i,r,a,o,s,c,p,f){ft.fromBufferAttribute(e,a),ut.fromBufferAttribute(e,o),pt.fromBufferAttribute(e,s);let u=Kn(n,ft,ut,pt,It,c,p,f);if(u){let l=new M;nt.getBarycoord(It,ft,ut,pt,l),i&&(Kt.fromBufferAttribute(i,a),Wt.fromBufferAttribute(i,o),$t.fromBufferAttribute(i,s),u.uv=nt.getInterpolation(It,ft,ut,pt,Kt,Wt,$t,new rt)),r&&(Kt.fromBufferAttribute(r,a),Wt.fromBufferAttribute(r,o),$t.fromBufferAttribute(r,s),u.uv1=nt.getInterpolation(It,ft,ut,pt,Kt,Wt,$t,new rt)),t&&(cn.fromBufferAttribute(t,a),an.fromBufferAttribute(t,o),ln.fromBufferAttribute(t,s),u.normal=nt.getInterpolation(It,ft,ut,pt,cn,an,ln,new M),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));let m={a,b:o,c:s,normal:new M,materialIndex:0};nt.getNormal(ft,ut,pt,m.normal),u.face=m,u.faceIndex=a,Zn&&(u.barycoord=l)}return u}function At(n,e,t,i,r,a,o){let s=i*3,c=s+0,p=s+1,f=s+2,u=n.index;n.index&&(c=u.getX(c),p=u.getX(p),f=u.getX(f));let{position:l,normal:m,uv:A,uv1:b}=n.attributes,y=Wn(t,l,m,A,b,c,p,f,e,a,o);return y?(y.faceIndex=i,r&&r.push(y),y):null}function V(n,e,t,i){let r=n.a,a=n.b,o=n.c,s=e,c=e+1,p=e+2;t&&(s=t.getX(s),c=t.getX(c),p=t.getX(p)),r.x=i.getX(s),r.y=i.getY(s),r.z=i.getZ(s),a.x=i.getX(c),a.y=i.getY(c),a.z=i.getZ(c),o.x=i.getX(p),o.y=i.getY(p),o.z=i.getZ(p)}function fn(n,e,t,i,r,a,o,s){let{geometry:c,_indirectBuffer:p}=n;for(let f=i,u=i+r;f<u;f++)At(c,e,t,f,a,o,s)}function un(n,e,t,i,r,a,o){let{geometry:s,_indirectBuffer:c}=n,p=1/0,f=null;for(let u=i,l=i+r;u<l;u++){let m;m=At(s,e,t,u,null,a,o),m&&m.distance<p&&(f=m,p=m.distance)}return f}function pn(n,e,t,i,r,a,o){let{geometry:s}=t,{index:c}=s,p=s.attributes.position;for(let f=n,u=e+n;f<u;f++){let l;if(l=f,V(o,l*3,c,p),o.needsUpdate=!0,i(o,l,r,a))return!0}return!1}function mn(n,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=n.geometry,i=t.index?t.index.array:null,r=t.attributes.position,a,o,s,c,p=0,f=n._roots;for(let l=0,m=f.length;l<m;l++)a=f[l],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),u(0,p),p+=a.byteLength;function u(l,m,A=!1){let b=l*2;if(s[b+15]===65535){let d=o[l+6],x=s[b+14],h=1/0,w=1/0,T=1/0,g=-1/0,B=-1/0,_=-1/0;for(let P=3*d,S=3*(d+x);P<S;P++){let E=i[P],v=r.getX(E),D=r.getY(E),I=r.getZ(E);v<h&&(h=v),v>g&&(g=v),D<w&&(w=D),D>B&&(B=D),I<T&&(T=I),I>_&&(_=I)}return c[l+0]!==h||c[l+1]!==w||c[l+2]!==T||c[l+3]!==g||c[l+4]!==B||c[l+5]!==_?(c[l+0]=h,c[l+1]=w,c[l+2]=T,c[l+3]=g,c[l+4]=B,c[l+5]=_,!0):!1}else{let d=l+8,x=o[l+6],h=d+m,w=x+m,T=A,g=!1,B=!1;e?T||(g=e.has(h),B=e.has(w),T=!g&&!B):(g=!0,B=!0);let _=T||g,P=T||B,S=!1;_&&(S=u(d,m,T));let E=!1;P&&(E=u(x,m,T));let v=S||E;if(v)for(let D=0;D<3;D++){let I=d+D,N=x+D,L=c[I],j=c[I+3],tt=c[N],U=c[N+3];c[l+D]=L<tt?L:tt,c[l+D+3]=j>U?j:U}return v}}}function Q(n,e,t,i,r){let a,o,s,c,p,f,u=1/t.direction.x,l=1/t.direction.y,m=1/t.direction.z,A=t.origin.x,b=t.origin.y,y=t.origin.z,d=e[n],x=e[n+3],h=e[n+1],w=e[n+3+1],T=e[n+2],g=e[n+3+2];return u>=0?(a=(d-A)*u,o=(x-A)*u):(a=(x-A)*u,o=(d-A)*u),l>=0?(s=(h-b)*l,c=(w-b)*l):(s=(w-b)*l,c=(h-b)*l),a>c||s>o||((s>a||isNaN(a))&&(a=s),(c<o||isNaN(o))&&(o=c),m>=0?(p=(T-y)*m,f=(g-y)*m):(p=(g-y)*m,f=(T-y)*m),a>f||p>o)?!1:((p>a||a!==a)&&(a=p),(f<o||o!==o)&&(o=f),a<=r&&o>=i)}function dn(n,e,t,i,r,a,o,s){let{geometry:c,_indirectBuffer:p}=n;for(let f=i,u=i+r;f<u;f++){let l=p?p[f]:f;At(c,e,t,l,a,o,s)}}function xn(n,e,t,i,r,a,o){let{geometry:s,_indirectBuffer:c}=n,p=1/0,f=null;for(let u=i,l=i+r;u<l;u++){let m;m=At(s,e,t,c?c[u]:u,null,a,o),m&&m.distance<p&&(f=m,p=m.distance)}return f}function yn(n,e,t,i,r,a,o){let{geometry:s}=t,{index:c}=s,p=s.attributes.position;for(let f=n,u=e+n;f<u;f++){let l;if(l=t.resolveTriangleIndex(f),V(o,l*3,c,p),o.needsUpdate=!0,i(o,l,r,a))return!0}return!1}function hn(n,e,t,i,r,a,o){F.setBuffer(n._roots[e]),Ae(0,n,t,i,r,a,o),F.clearBuffer()}function Ae(n,e,t,i,r,a,o){let{float32Array:s,uint16Array:c,uint32Array:p}=F,f=n*2;if(R(f,c)){let l=k(n,p),m=H(f,c);fn(e,t,i,l,m,r,a,o)}else{let l=G(n);Q(l,s,i,a,o)&&Ae(l,e,t,i,r,a,o);let m=X(n,p);Q(m,s,i,a,o)&&Ae(m,e,t,i,r,a,o)}}var $n=["x","y","z"];function Tn(n,e,t,i,r,a){F.setBuffer(n._roots[e]);let o=be(0,n,t,i,r,a);return F.clearBuffer(),o}function be(n,e,t,i,r,a){let{float32Array:o,uint16Array:s,uint32Array:c}=F,p=n*2;if(R(p,s)){let u=k(n,c),l=H(p,s);return un(e,t,i,u,l,r,a)}else{let u=Gt(n,c),l=$n[u],A=i.direction[l]>=0,b,y;A?(b=G(n),y=X(n,c)):(b=X(n,c),y=G(n));let x=Q(b,o,i,r,a)?be(b,e,t,i,r,a):null;if(x){let T=x.point[l];if(A?T<=o[y+u]:T>=o[y+u+3])return x}let w=Q(y,o,i,r,a)?be(y,e,t,i,r,a):null;return x&&w?x.distance<=w.distance?x:w:x||w||null}}var Jt=new q,bt=new Y,wt=new Y,Nt=new Z,An=new O,Qt=new O;function bn(n,e,t,i){F.setBuffer(n._roots[e]);let r=we(0,n,t,i);return F.clearBuffer(),r}function we(n,e,t,i,r=null){let{float32Array:a,uint16Array:o,uint32Array:s}=F,c=n*2;if(r===null&&(t.boundingBox||t.computeBoundingBox(),An.set(t.boundingBox.min,t.boundingBox.max,i),r=An),R(c,o)){let f=e.geometry,u=f.index,l=f.attributes.position,m=t.index,A=t.attributes.position,b=k(n,s),y=H(c,o);if(Nt.copy(i).invert(),t.boundsTree)return C(n,a,Qt),Qt.matrix.copy(Nt),Qt.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:x=>Qt.intersectsBox(x),intersectsTriangle:x=>{x.a.applyMatrix4(i),x.b.applyMatrix4(i),x.c.applyMatrix4(i),x.needsUpdate=!0;for(let h=b*3,w=(y+b)*3;h<w;h+=3)if(V(wt,h,u,l),wt.needsUpdate=!0,x.intersectsTriangle(wt))return!0;return!1}});for(let d=b*3,x=(y+b)*3;d<x;d+=3){V(bt,d,u,l),bt.a.applyMatrix4(Nt),bt.b.applyMatrix4(Nt),bt.c.applyMatrix4(Nt),bt.needsUpdate=!0;for(let h=0,w=m.count;h<w;h+=3)if(V(wt,h,m,A),wt.needsUpdate=!0,bt.intersectsTriangle(wt))return!0}}else{let f=n+8,u=s[n+6];return C(f,a,Jt),!!(r.intersectsBox(Jt)&&we(f,e,t,i,r)||(C(u,a,Jt),r.intersectsBox(Jt)&&we(u,e,t,i,r)))}}var te=new Z,ge=new O,Ft=new O,Jn=new M,Qn=new M,ti=new M,ei=new M;function wn(n,e,t,i={},r={},a=0,o=1/0){e.boundingBox||e.computeBoundingBox(),ge.set(e.boundingBox.min,e.boundingBox.max,t),ge.needsUpdate=!0;let s=n.geometry,c=s.attributes.position,p=s.index,f=e.attributes.position,u=e.index,l=K.getPrimitive(),m=K.getPrimitive(),A=Jn,b=Qn,y=null,d=null;r&&(y=ti,d=ei);let x=1/0,h=null,w=null;return te.copy(t).invert(),Ft.matrix.copy(te),n.shapecast({boundsTraverseOrder:T=>ge.distanceToBox(T),intersectsBounds:(T,g,B)=>B<x&&B<o?(g&&(Ft.min.copy(T.min),Ft.max.copy(T.max),Ft.needsUpdate=!0),!0):!1,intersectsRange:(T,g)=>{if(e.boundsTree)return e.boundsTree.shapecast({boundsTraverseOrder:_=>Ft.distanceToBox(_),intersectsBounds:(_,P,S)=>S<x&&S<o,intersectsRange:(_,P)=>{for(let S=_,E=_+P;S<E;S++){V(m,3*S,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let v=T,D=T+g;v<D;v++){V(l,3*v,p,c),l.needsUpdate=!0;let I=l.distanceToTriangle(m,A,y);if(I<x&&(b.copy(A),d&&d.copy(y),x=I,h=v,w=S),I<a)return!0}}}});{let B=it(e);for(let _=0,P=B;_<P;_++){V(m,3*_,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let S=T,E=T+g;S<E;S++){V(l,3*S,p,c),l.needsUpdate=!0;let v=l.distanceToTriangle(m,A,y);if(v<x&&(b.copy(A),d&&d.copy(y),x=v,h=S,w=_),v<a)return!0}}}}}),K.releasePrimitive(l),K.releasePrimitive(m),x===1/0?null:(i.point?i.point.copy(b):i.point=b.clone(),i.distance=x,i.faceIndex=h,r&&(r.point?r.point.copy(d):r.point=d.clone(),r.point.applyMatrix4(te),b.applyMatrix4(te),r.distance=b.sub(r.point).length(),r.faceIndex=w),i)}function gn(n,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=n.geometry,i=t.index?t.index.array:null,r=t.attributes.position,a,o,s,c,p=0,f=n._roots;for(let l=0,m=f.length;l<m;l++)a=f[l],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),u(0,p),p+=a.byteLength;function u(l,m,A=!1){let b=l*2;if(s[b+15]===65535){let d=o[l+6],x=s[b+14],h=1/0,w=1/0,T=1/0,g=-1/0,B=-1/0,_=-1/0;for(let P=d,S=d+x;P<S;P++){let E=3*n.resolveTriangleIndex(P);for(let v=0;v<3;v++){let D=E+v;D=i?i[D]:D;let I=r.getX(D),N=r.getY(D),L=r.getZ(D);I<h&&(h=I),I>g&&(g=I),N<w&&(w=N),N>B&&(B=N),L<T&&(T=L),L>_&&(_=L)}}return c[l+0]!==h||c[l+1]!==w||c[l+2]!==T||c[l+3]!==g||c[l+4]!==B||c[l+5]!==_?(c[l+0]=h,c[l+1]=w,c[l+2]=T,c[l+3]=g,c[l+4]=B,c[l+5]=_,!0):!1}else{let d=l+8,x=o[l+6],h=d+m,w=x+m,T=A,g=!1,B=!1;e?T||(g=e.has(h),B=e.has(w),T=!g&&!B):(g=!0,B=!0);let _=T||g,P=T||B,S=!1;_&&(S=u(d,m,T));let E=!1;P&&(E=u(x,m,T));let v=S||E;if(v)for(let D=0;D<3;D++){let I=d+D,N=x+D,L=c[I],j=c[I+3],tt=c[N],U=c[N+3];c[l+D]=L<tt?L:tt,c[l+D+3]=j>U?j:U}return v}}}function Bn(n,e,t,i,r,a,o){F.setBuffer(n._roots[e]),Be(0,n,t,i,r,a,o),F.clearBuffer()}function Be(n,e,t,i,r,a,o){let{float32Array:s,uint16Array:c,uint32Array:p}=F,f=n*2;if(R(f,c)){let l=k(n,p),m=H(f,c);dn(e,t,i,l,m,r,a,o)}else{let l=G(n);Q(l,s,i,a,o)&&Be(l,e,t,i,r,a,o);let m=X(n,p);Q(m,s,i,a,o)&&Be(m,e,t,i,r,a,o)}}var ni=["x","y","z"];function vn(n,e,t,i,r,a){F.setBuffer(n._roots[e]);let o=ve(0,n,t,i,r,a);return F.clearBuffer(),o}function ve(n,e,t,i,r,a){let{float32Array:o,uint16Array:s,uint32Array:c}=F,p=n*2;if(R(p,s)){let u=k(n,c),l=H(p,s);return xn(e,t,i,u,l,r,a)}else{let u=Gt(n,c),l=ni[u],A=i.direction[l]>=0,b,y;A?(b=G(n),y=X(n,c)):(b=X(n,c),y=G(n));let x=Q(b,o,i,r,a)?ve(b,e,t,i,r,a):null;if(x){let T=x.point[l];if(A?T<=o[y+u]:T>=o[y+u+3])return x}let w=Q(y,o,i,r,a)?ve(y,e,t,i,r,a):null;return x&&w?x.distance<=w.distance?x:w:x||w||null}}var ee=new q,gt=new Y,Bt=new Y,Lt=new Z,Pn=new O,ne=new O;function _n(n,e,t,i){F.setBuffer(n._roots[e]);let r=Pe(0,n,t,i);return F.clearBuffer(),r}function Pe(n,e,t,i,r=null){let{float32Array:a,uint16Array:o,uint32Array:s}=F,c=n*2;if(r===null&&(t.boundingBox||t.computeBoundingBox(),Pn.set(t.boundingBox.min,t.boundingBox.max,i),r=Pn),R(c,o)){let f=e.geometry,u=f.index,l=f.attributes.position,m=t.index,A=t.attributes.position,b=k(n,s),y=H(c,o);if(Lt.copy(i).invert(),t.boundsTree)return C(n,a,ne),ne.matrix.copy(Lt),ne.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:x=>ne.intersectsBox(x),intersectsTriangle:x=>{x.a.applyMatrix4(i),x.b.applyMatrix4(i),x.c.applyMatrix4(i),x.needsUpdate=!0;for(let h=b,w=y+b;h<w;h++)if(V(Bt,3*e.resolveTriangleIndex(h),u,l),Bt.needsUpdate=!0,x.intersectsTriangle(Bt))return!0;return!1}});for(let d=b,x=y+b;d<x;d++){let h=e.resolveTriangleIndex(d);V(gt,3*h,u,l),gt.a.applyMatrix4(Lt),gt.b.applyMatrix4(Lt),gt.c.applyMatrix4(Lt),gt.needsUpdate=!0;for(let w=0,T=m.count;w<T;w+=3)if(V(Bt,w,m,A),Bt.needsUpdate=!0,gt.intersectsTriangle(Bt))return!0}}else{let f=n+8,u=s[n+6];return C(f,a,ee),!!(r.intersectsBox(ee)&&Pe(f,e,t,i,r)||(C(u,a,ee),r.intersectsBox(ee)&&Pe(u,e,t,i,r)))}}var ie=new Z,_e=new O,Ct=new O,ii=new M,oi=new M,ri=new M,si=new M;function Sn(n,e,t,i={},r={},a=0,o=1/0){e.boundingBox||e.computeBoundingBox(),_e.set(e.boundingBox.min,e.boundingBox.max,t),_e.needsUpdate=!0;let s=n.geometry,c=s.attributes.position,p=s.index,f=e.attributes.position,u=e.index,l=K.getPrimitive(),m=K.getPrimitive(),A=ii,b=oi,y=null,d=null;r&&(y=ri,d=si);let x=1/0,h=null,w=null;return ie.copy(t).invert(),Ct.matrix.copy(ie),n.shapecast({boundsTraverseOrder:T=>_e.distanceToBox(T),intersectsBounds:(T,g,B)=>B<x&&B<o?(g&&(Ct.min.copy(T.min),Ct.max.copy(T.max),Ct.needsUpdate=!0),!0):!1,intersectsRange:(T,g)=>{if(e.boundsTree){let B=e.boundsTree;return B.shapecast({boundsTraverseOrder:_=>Ct.distanceToBox(_),intersectsBounds:(_,P,S)=>S<x&&S<o,intersectsRange:(_,P)=>{for(let S=_,E=_+P;S<E;S++){let v=B.resolveTriangleIndex(S);V(m,3*v,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let D=T,I=T+g;D<I;D++){let N=n.resolveTriangleIndex(D);V(l,3*N,p,c),l.needsUpdate=!0;let L=l.distanceToTriangle(m,A,y);if(L<x&&(b.copy(A),d&&d.copy(y),x=L,h=D,w=S),L<a)return!0}}}})}else{let B=it(e);for(let _=0,P=B;_<P;_++){V(m,3*_,u,f),m.a.applyMatrix4(t),m.b.applyMatrix4(t),m.c.applyMatrix4(t),m.needsUpdate=!0;for(let S=T,E=T+g;S<E;S++){let v=n.resolveTriangleIndex(S);V(l,3*v,p,c),l.needsUpdate=!0;let D=l.distanceToTriangle(m,A,y);if(D<x&&(b.copy(A),d&&d.copy(y),x=D,h=S,w=_),D<a)return!0}}}}}),K.releasePrimitive(l),K.releasePrimitive(m),x===1/0?null:(i.point?i.point.copy(b):i.point=b.clone(),i.distance=x,i.faceIndex=h,r&&(r.point?r.point.copy(d):r.point=d.clone(),r.point.applyMatrix4(ie),b.applyMatrix4(ie),r.distance=b.sub(r.point).length(),r.faceIndex=w),i)}function En(){return typeof SharedArrayBuffer<"u"}var Vt=new F.constructor,oe=new F.constructor,lt=new ct(()=>new q),vt=new q,Pt=new q,Se=new q,Ee=new q,De=!1;function Dn(n,e,t,i){if(De)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");De=!0;let r=n._roots,a=e._roots,o,s=0,c=0,p=new Z().copy(t).invert();for(let f=0,u=r.length;f<u;f++){Vt.setBuffer(r[f]),c=0;let l=lt.getPrimitive();C(0,Vt.float32Array,l),l.applyMatrix4(p);for(let m=0,A=a.length;m<A&&(oe.setBuffer(a[m]),o=et(0,0,t,p,i,s,c,0,0,l),oe.clearBuffer(),c+=a[m].length,!o);m++);if(lt.releasePrimitive(l),Vt.clearBuffer(),s+=r[f].length,o)break}return De=!1,o}function et(n,e,t,i,r,a=0,o=0,s=0,c=0,p=null,f=!1){let u,l;f?(u=oe,l=Vt):(u=Vt,l=oe);let m=u.float32Array,A=u.uint32Array,b=u.uint16Array,y=l.float32Array,d=l.uint32Array,x=l.uint16Array,h=n*2,w=e*2,T=R(h,b),g=R(w,x),B=!1;if(g&&T)f?B=r(k(e,d),H(e*2,x),k(n,A),H(n*2,b),c,o+e,s,a+n):B=r(k(n,A),H(n*2,b),k(e,d),H(e*2,x),s,a+n,c,o+e);else if(g){let _=lt.getPrimitive();C(e,y,_),_.applyMatrix4(t);let P=G(n),S=X(n,A);C(P,m,vt),C(S,m,Pt);let E=_.intersectsBox(vt),v=_.intersectsBox(Pt);B=E&&et(e,P,i,t,r,o,a,c,s+1,_,!f)||v&&et(e,S,i,t,r,o,a,c,s+1,_,!f),lt.releasePrimitive(_)}else{let _=G(e),P=X(e,d);C(_,y,Se),C(P,y,Ee);let S=p.intersectsBox(Se),E=p.intersectsBox(Ee);if(S&&E)B=et(n,_,t,i,r,a,o,s,c+1,p,f)||et(n,P,t,i,r,a,o,s,c+1,p,f);else if(S)if(T)B=et(n,_,t,i,r,a,o,s,c+1,p,f);else{let v=lt.getPrimitive();v.copy(Se).applyMatrix4(t);let D=G(n),I=X(n,A);C(D,m,vt),C(I,m,Pt);let N=v.intersectsBox(vt),L=v.intersectsBox(Pt);B=N&&et(_,D,i,t,r,o,a,c,s+1,v,!f)||L&&et(_,I,i,t,r,o,a,c,s+1,v,!f),lt.releasePrimitive(v)}else if(E)if(T)B=et(n,P,t,i,r,a,o,s,c+1,p,f);else{let v=lt.getPrimitive();v.copy(Ee).applyMatrix4(t);let D=G(n),I=X(n,A);C(D,m,vt),C(I,m,Pt);let N=v.intersectsBox(vt),L=v.intersectsBox(Pt);B=N&&et(P,D,i,t,r,o,a,c,s+1,v,!f)||L&&et(P,I,i,t,r,o,a,c,s+1,v,!f),lt.releasePrimitive(v)}}return B}var re=new O,Mn=new q,ci={strategy:0,maxDepth:40,maxLeafTris:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null},Rt=class n{static serialize(e,t={}){t={cloneBuffers:!0,...t};let i=e.geometry,r=e._roots,a=e._indirectBuffer,o=i.getIndex(),s;return t.cloneBuffers?s={roots:r.map(c=>c.slice()),index:o?o.array.slice():null,indirectBuffer:a?a.slice():null}:s={roots:r,index:o?o.array:null,indirectBuffer:a},s}static deserialize(e,t,i={}){i={setIndex:!0,indirect:!!e.indirectBuffer,...i};let{index:r,roots:a,indirectBuffer:o}=e,s=new n(t,{...i,[kt]:!0});if(s._roots=a,s._indirectBuffer=o||null,i.setIndex){let c=t.getIndex();if(c===null){let p=new zt(e.index,1,!1);t.setIndex(p)}else c.array!==r&&(c.array.set(r),c.needsUpdate=!0)}return s}get indirect(){return!!this._indirectBuffer}constructor(e,t={}){if(e.isBufferGeometry){if(e.index&&e.index.isInterleavedBufferAttribute)throw new Error("MeshBVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("MeshBVH: Only BufferGeometries are supported.");if(t=Object.assign({...ci,[kt]:!1},t),t.useSharedArrayBuffer&&!En())throw new Error("MeshBVH: SharedArrayBuffer is not available.");this.geometry=e,this._roots=null,this._indirectBuffer=null,t[kt]||(nn(this,t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new q))),this.resolveTriangleIndex=t.indirect?i=>this._indirectBuffer[i]:i=>i}refit(e=null){return(this.indirect?gn:mn)(this,e)}traverse(e,t=0){let i=this._roots[t],r=new Uint32Array(i),a=new Uint16Array(i);o(0);function o(s,c=0){let p=s*2,f=a[p+15]===65535;if(f){let u=r[s+6],l=a[p+14];e(c,f,new Float32Array(i,s*4,6),u,l)}else{let u=s+32/4,l=r[s+6],m=r[s+7];e(c,f,new Float32Array(i,s*4,6),m)||(o(u,c+1),o(l,c+1))}}}raycast(e,t=se,i=0,r=1/0){let a=this._roots,o=this.geometry,s=[],c=t.isMaterial,p=Array.isArray(t),f=o.groups,u=c?t.side:t,l=this.indirect?Bn:hn;for(let m=0,A=a.length;m<A;m++){let b=p?t[f[m].materialIndex].side:u,y=s.length;if(l(this,m,b,e,s,i,r),p){let d=f[m].materialIndex;for(let x=y,h=s.length;x<h;x++)s[x].face.materialIndex=d}}return s}raycastFirst(e,t=se,i=0,r=1/0){let a=this._roots,o=this.geometry,s=t.isMaterial,c=Array.isArray(t),p=null,f=o.groups,u=s?t.side:t,l=this.indirect?vn:Tn;for(let m=0,A=a.length;m<A;m++){let b=c?t[f[m].materialIndex].side:u,y=l(this,m,b,e,i,r);y!=null&&(p==null||y.distance<p.distance)&&(p=y,c&&(y.face.materialIndex=f[m].materialIndex))}return p}intersectsGeometry(e,t){let i=!1,r=this._roots,a=this.indirect?_n:bn;for(let o=0,s=r.length;o<s&&(i=a(this,o,e,t),!i);o++);return i}shapecast(e){let t=K.getPrimitive(),i=this.indirect?yn:pn,{boundsTraverseOrder:r,intersectsBounds:a,intersectsRange:o,intersectsTriangle:s}=e;if(o&&s){let u=o;o=(l,m,A,b,y)=>u(l,m,A,b,y)?!0:i(l,m,this,s,A,b,t)}else o||(s?o=(u,l,m,A)=>i(u,l,this,s,m,A,t):o=(u,l,m)=>m);let c=!1,p=0,f=this._roots;for(let u=0,l=f.length;u<l;u++){let m=f[u];if(c=rn(this,u,a,o,r,p),c)break;p+=m.byteLength}return K.releasePrimitive(t),c}bvhcast(e,t,i){let{intersectsRanges:r,intersectsTriangles:a}=i,o=K.getPrimitive(),s=this.geometry.index,c=this.geometry.attributes.position,p=this.indirect?A=>{let b=this.resolveTriangleIndex(A);V(o,b*3,s,c)}:A=>{V(o,A*3,s,c)},f=K.getPrimitive(),u=e.geometry.index,l=e.geometry.attributes.position,m=e.indirect?A=>{let b=e.resolveTriangleIndex(A);V(f,b*3,u,l)}:A=>{V(f,A*3,u,l)};if(a){let A=(b,y,d,x,h,w,T,g)=>{for(let B=d,_=d+x;B<_;B++){m(B),f.a.applyMatrix4(t),f.b.applyMatrix4(t),f.c.applyMatrix4(t),f.needsUpdate=!0;for(let P=b,S=b+y;P<S;P++)if(p(P),o.needsUpdate=!0,a(o,f,P,B,h,w,T,g))return!0}return!1};if(r){let b=r;r=function(y,d,x,h,w,T,g,B){return b(y,d,x,h,w,T,g,B)?!0:A(y,d,x,h,w,T,g,B)}}else r=A}return Dn(this,e,t,r)}intersectsBox(e,t){return re.set(e.min,e.max,t),re.needsUpdate=!0,this.shapecast({intersectsBounds:i=>re.intersectsBox(i),intersectsTriangle:i=>re.intersectsTriangle(i)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,i={},r={},a=0,o=1/0){return(this.indirect?Sn:wn)(this,e,t,i,r,a,o)}closestPointToPoint(e,t={},i=0,r=1/0){return sn(this,e,t,i,r)}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(i=>{C(0,new Float32Array(i),Mn),e.union(Mn)}),e}};var In=`

// A stack of uint32 indices can can store the indices for
// a perfectly balanced tree with a depth up to 31. Lower stack
// depth gets higher performance.
//
// However not all trees are balanced. Best value to set this to
// is the trees max depth.
#ifndef BVH_STACK_DEPTH
#define BVH_STACK_DEPTH 60
#endif

#ifndef INFINITY
#define INFINITY 1e20
#endif

// Utilities
uvec4 uTexelFetch1D( usampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

ivec4 iTexelFetch1D( isampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 texelFetch1D( sampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 textureSampleBarycoord( sampler2D tex, vec3 barycoord, uvec3 faceIndices ) {

	return
		barycoord.x * texelFetch1D( tex, faceIndices.x ) +
		barycoord.y * texelFetch1D( tex, faceIndices.y ) +
		barycoord.z * texelFetch1D( tex, faceIndices.z );

}

void ndcToCameraRay(
	vec2 coord, mat4 cameraWorld, mat4 invProjectionMatrix,
	out vec3 rayOrigin, out vec3 rayDirection
) {

	// get camera look direction and near plane for camera clipping
	vec4 lookDirection = cameraWorld * vec4( 0.0, 0.0, - 1.0, 0.0 );
	vec4 nearVector = invProjectionMatrix * vec4( 0.0, 0.0, - 1.0, 1.0 );
	float near = abs( nearVector.z / nearVector.w );

	// get the camera direction and position from camera matrices
	vec4 origin = cameraWorld * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec4 direction = invProjectionMatrix * vec4( coord, 0.5, 1.0 );
	direction /= direction.w;
	direction = cameraWorld * direction - origin;

	// slide the origin along the ray until it sits at the near clip plane position
	origin.xyz += direction.xyz * near / dot( direction, lookDirection );

	rayOrigin = origin.xyz;
	rayDirection = direction.xyz;

}
`;var Nn=`

#ifndef TRI_INTERSECT_EPSILON
#define TRI_INTERSECT_EPSILON 1e-5
#endif

// Raycasting
bool intersectsBounds( vec3 rayOrigin, vec3 rayDirection, vec3 boundsMin, vec3 boundsMax, out float dist ) {

	// https://www.reddit.com/r/opengl/comments/8ntzz5/fast_glsl_ray_box_intersection/
	// https://tavianator.com/2011/ray_box.html
	vec3 invDir = 1.0 / rayDirection;

	// find intersection distances for each plane
	vec3 tMinPlane = invDir * ( boundsMin - rayOrigin );
	vec3 tMaxPlane = invDir * ( boundsMax - rayOrigin );

	// get the min and max distances from each intersection
	vec3 tMinHit = min( tMaxPlane, tMinPlane );
	vec3 tMaxHit = max( tMaxPlane, tMinPlane );

	// get the furthest hit distance
	vec2 t = max( tMinHit.xx, tMinHit.yz );
	float t0 = max( t.x, t.y );

	// get the minimum hit distance
	t = min( tMaxHit.xx, tMaxHit.yz );
	float t1 = min( t.x, t.y );

	// set distance to 0.0 if the ray starts inside the box
	dist = max( t0, 0.0 );

	return t1 >= dist;

}

bool intersectsTriangle(
	vec3 rayOrigin, vec3 rayDirection, vec3 a, vec3 b, vec3 c,
	out vec3 barycoord, out vec3 norm, out float dist, out float side
) {

	// https://stackoverflow.com/questions/42740765/intersection-between-line-and-triangle-in-3d
	vec3 edge1 = b - a;
	vec3 edge2 = c - a;
	norm = cross( edge1, edge2 );

	float det = - dot( rayDirection, norm );
	float invdet = 1.0 / det;

	vec3 AO = rayOrigin - a;
	vec3 DAO = cross( AO, rayDirection );

	vec4 uvt;
	uvt.x = dot( edge2, DAO ) * invdet;
	uvt.y = - dot( edge1, DAO ) * invdet;
	uvt.z = dot( AO, norm ) * invdet;
	uvt.w = 1.0 - uvt.x - uvt.y;

	// set the hit information
	barycoord = uvt.wxy; // arranged in A, B, C order
	dist = uvt.z;
	side = sign( det );
	norm = side * normalize( norm );

	// add an epsilon to avoid misses between triangles
	uvt += vec4( TRI_INTERSECT_EPSILON );

	return all( greaterThanEqual( uvt, vec4( 0.0 ) ) );

}

bool intersectTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// outputs
	inout float minDistance, inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	bool found = false;
	vec3 localBarycoord, localNormal;
	float localDist, localSide;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		if (
			intersectsTriangle( rayOrigin, rayDirection, a, b, c, localBarycoord, localNormal, localDist, localSide )
			&& localDist < minDistance
		) {

			found = true;
			minDistance = localDist;

			faceIndices = uvec4( indices.xyz, i );
			faceNormal = localNormal;

			side = localSide;
			barycoord = localBarycoord;
			dist = localDist;

		}

	}

	return found;

}

bool intersectsBVHNodeBounds( vec3 rayOrigin, vec3 rayDirection, sampler2D bvhBounds, uint currNodeIndex, out float dist ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return intersectsBounds( rayOrigin, rayDirection, boundsMin, boundsMax, dist );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhIntersectFirstHit(		bvh,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)	_bvhIntersectFirstHit(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)

bool _bvhIntersectFirstHit(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// output variables split into separate variables due to output precision
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float triangleDistance = INFINITY;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance;
		if (
			! intersectsBVHNodeBounds( rayOrigin, rayDirection, bvh_bvhBounds, currNodeIndex, boundsHitDistance )
			|| boundsHitDistance > triangleDistance
		) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );

		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;

			found = intersectTriangles(
				bvh_position, bvh_index, offset, count,
				rayOrigin, rayDirection, triangleDistance,
				faceIndices, faceNormal, barycoord, side, dist
			) || found;

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;

			bool leftToRight = rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;

			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return found;

}
`;var Qr=`
	${In}
	${Nn}
`;function Ln(n){return n.boundsTree=new Rt(n,{maxLeafTris:6}),n}function Fn(n,e,t){let i=new Oe(t,1).attributes.position,r=[],a=(l,m)=>new M().fromBufferAttribute(l,m);for(let l=0;l<i.count;l+=3){let m=new dt().setFromCoplanarPoints(...[0,1,2].map(A=>a(i,l+A)));m.constant>0&&m.negate(),r.push(m.translate(e))}let o=n.attributes.position,s=n.index,c=[],p=new q().setFromCenterAndSize(e,new M(2*t,2*t,2*t)),f=new nt;for(let l=0;l<s.count;l+=3){if(f.setFromAttributeAndIndices(o,s.getX(l),s.getX(l+1),s.getX(l+2)),!p.intersectsTriangle(f))continue;let m=[f.a,f.b,f.c];for(let A of r){let b=[],y=m.at(-1),d=A.distanceToPoint(y);for(let x of m){let h=A.distanceToPoint(x);h<0!=d<0&&b.push(y.clone().lerp(x,d/(d-h))),h<=0&&b.push(x),y=x,d=h}if(m=b,m.length<3)break}for(let A=1;A+1<m.length;A++)c.push(...m[0].toArray(),...m[A].toArray(),...m[A+1].toArray())}if(!c.length)throw Error("\u89E6\u70B9\u9644\u8FD1\u6CA1\u6709\u53EF\u7528\u51E0\u4F55\u4F53\uFF0C\u8BF7\u91CD\u65B0\u6807\u8BB0");let u=new ze;return u.setAttribute("position",new Ue(c,3)),Ln(u)}var li=new Z;function Cn(n,e){return li.copy(n.world).invert().multiply(e.world)}function fi(n,e){let t=n.nodes.filter(a=>Object.hasOwn(e.links,a.name));for(let a of t)a.g=Ln(ke(e.links[a.name])),a.box=new q;let i=[];for(let[a,o]of t.entries())for(let s of t.slice(a+1))s.parentNode===o||s.parentNode?.parentNode===o||o.name==="palm"&&s.name==="lfproximal"&&s.parentNode?.parentNode?.parentNode===o||i.push([o,s]);let r={intersectsTriangles:(a,o)=>a.intersectsTriangle(o)};return(a=null)=>{for(let o of t)o.box.copy(o.g.boundingBox).applyMatrix4(o.world);for(let[o,s]of i)if(!(a&&!a.has(o)&&!a.has(s))&&o.box.intersectsBox(s.box)&&o.g.boundsTree.bvhcast(s.g.boundsTree,Cn(o,s),r))return o.name+" / "+s.name;return null}}function ui(n,e,t){let i=t.clone().invert(),r=1/0,a,o;function s(c,p,f,u){let l=c.attributes.position,m=new M,A=Math.max(1,Math.floor(l.count/160));for(let b=0;b<l.count;b+=A){m.fromBufferAttribute(l,b);let y=p.boundsTree.closestPointToPoint(m.clone().applyMatrix4(f),{},0,r);y&&y.distance<r&&(r=y.distance,a=u?y.point:m.clone(),o=u?m.clone():y.point)}}s(n,e,i,!1),s(e,n,t,!0);for(let c=0;c<12;c++){a=n.boundsTree.closestPointToPoint(o.clone().applyMatrix4(t)).point,o=e.boundsTree.closestPointToPoint(a.clone().applyMatrix4(i)).point;let p=a.distanceTo(o.clone().applyMatrix4(t));if(Math.abs(p-r)<1e-6)break;r=p}return{distance:a.distanceTo(o.clone().applyMatrix4(t)),points:[a.toArray(),o.toArray()]}}function pi(n,e){let t=He(n),i=fi(t,n),r=i();if(r)throw Error("\u521D\u59CB\u59FF\u6001\u7F51\u683C\u76F8\u4EA4\uFF0C\u8BF7\u68C0\u67E5 "+r);let a={quick:6,standard:15,deep:35}[e],o={quick:20,standard:40,deep:80}[e],s=Ot(n.out),c=n.points.thumb,p=t.byName.get(c.link),f=Ot(c.xyz),u=Fn(p.g,f,10),l=4587,m=()=>(l=Math.imul(1664525,l)+1013904223>>>0)/4294967296,A=[];for(let b=0;b<=10;b++){let y=n.points[b],d=t.byName.get(y.link),x=Ot(y.xyz),h=Fn(d.g,x,8),w=new Set;for(let E of[p,d])for(let v=E;v;v=v.parentNode)v.i!=null&&t.rules[v.i].m!==0&&w.add(t.rules[v.i].index);let T=t.free.filter(E=>w.has(E.index)),g=new Set;for(let E of t.nodes){let v=t.rules[E.i];(g.has(E.parentNode)||v?.m&&w.has(v.index))&&g.add(E)}let B=[],_=new M,P=new M;for(let E=0;E<a;E++){let N=function(){return t.fk(t.expand(v)),_.copy(f).applyMatrix4(p.world),P.copy(x).applyMatrix4(d.world).add(I),b>=7&&P.addScaledVector(s,D),(_.distanceTo(P)-D)**2+.04*T.reduce((U,mt)=>U+v[mt.index]**2,0)},v=t.home.slice(),D=E%4*1.5;for(let U of T)v[U.index]=U.lower+(U.upper-U.lower)*(E?m():.5);let I=new M(m()-.5,m()-.5,m()-.5).multiplyScalar(E%3?3:0),L=N(),j=.24;for(let U=0;U<100&&j>4e-5;U++){let mt=L;for(let z=0;z<T.length;z++){let{index:W,lower:Ut,upper:Me}=T[(U+z)%T.length],Ie=v[W],Ne=Ie;for(let Vn of[1,-1]){v[W]=Math.max(Ut,Math.min(Me,Ie+Vn*(Me-Ut)*j));let Fe=N();Fe<L&&(L=Fe,Ne=v[W])}v[W]=Ne}(mt-L<1e-5||U%8===7)&&(j*=.53)}let tt=t.expand(v);t.fk(tt),B.push({q:tt,error:_.copy(f).applyMatrix4(p.world).distanceTo(P.copy(x).applyMatrix4(d.world))})}B.sort((E,v)=>E.error-v.error);let S=null;for(let E of B){let D=E.q.map((z,W)=>z-n.home[W]),I=z=>n.home.map((W,Ut)=>W+z*D[Ut]),N=0,L=1;for(let z=1;z<=6;z++){if(t.fk(I(z/6)),i(g)){L=z/6;break}N=z/6}if(N<1)for(let z=0;z<13;z++){let W=(L+N)/2;t.fk(I(W)),i(g)?L=W:N=W}let j=I(Math.max(0,N-1e-5)),tt=j.map((z,W)=>(z+n.home[W])/2);t.fk(j);let U=ui(u,h,Cn(p,d));if(!Number.isFinite(U.distance)||S&&U.distance>=S.gap)continue;let mt=!0;for(let z=o;z>0;z--)if(t.fk(qe(n,{end:j,via:tt},z/o)),i(g)){mt=!1;break}if(mt&&(S={k:b,via:tt,end:j,gap:U.distance,points:U.points}),S&&S.gap<.05)break}A.push(S||{k:b,gap:null,error:"\u672A\u627E\u5230\u65E0\u76F8\u4EA4\u8DEF\u5F84"}),postMessage({completed:b+1})}return{rows:A}}self.onmessage=n=>{try{postMessage(pi(n.data.model,n.data.mode))}catch(e){postMessage({error:e.message})}};
