// 시안 전용 GIF89a. 각 장면의 실제 색 분포를 256색으로 줄이고 LZW로 저장한다.
window.studioGIF=(w,h)=>{
 const out=[], put=(...values)=>out.push(...values), word=n=>put(n&255,n>>8), ascii=s=>put(...Array.from(s,c=>c.charCodeAt(0)));
 ascii('GIF89a');word(w);word(h);put(0x70,0,0,33,255,11);ascii('NETSCAPE2.0');put(3,1,0,0,0);
 function indexed(data){
   const hist=new Uint32Array(32768), pixels=new Uint16Array(w*h), pal=new Uint8Array(768), ids=new Uint8Array(32768);
   for(let i=0;i<pixels.length;i++){let p=i*4,q=(data[p]>>3)<<10|(data[p+1]>>3)<<5|(data[p+2]>>3);pixels[i]=q;hist[q]++}
   const used=[];for(let i=0;i<hist.length;i++)if(hist[i])used.push(i);
   function split(a,base,span){
     if(span===1||a.length<2){
       let r=0,g=0,b=0,n=0;
       for(const c of a){const cnt=hist[c];n+=cnt;r+=(c>>10)*cnt;g+=(c>>5&31)*cnt;b+=(c&31)*cnt;ids[c]=base}
       for(const [j,v] of [r,g,b].entries())pal[3*base+j]=Math.min(255,Math.round(v*8/n+3));
       return;
     }
     let range=-1,shift=0;
     for(const k of [5,10,0]){let lo=32,hi=-1;for(const c of a){const v=c>>k&31;lo=Math.min(lo,v);hi=Math.max(hi,v)}if(hi-lo>range){range=hi-lo;shift=k}}
     a.sort((x,y)=>(x>>shift&31)-(y>>shift&31));
     const half=a.reduce((s,c)=>s+Math.sqrt(hist[c]),0)/2;
     let i=0,m=0;while(i<a.length-1&&m<half)m+=Math.sqrt(hist[a[i++]]);
     split(a.slice(0,i),base,span/2);split(a.slice(i),base+span/2,span/2);
   }
   split(used,0,256);put(...pal);return Uint8Array.from(pixels,p=>ids[p])
 }
 function frame(rgba,delay){
   put(33,249,4,4);word(delay);put(0,0,44);word(0);word(0);word(w);word(h);put(135);
   const pix=indexed(rgba);put(8);
   const bits=[],dict=new Map();let acc=0,len=0,size=9,next=258;
   function emit(code){acc|=code<<len;len+=size;while(len>=8){bits.push(acc&255);acc>>>=8;len-=8}if(next===1<<size&&size<12)size++}
   emit(256);let last=pix[0];
   for(let i=1;i<pix.length;i++){
     const pair=last*256+pix[i],hit=dict.get(pair);
     if(hit!==undefined){last=hit;continue}
     emit(last);
     if(next<4096)dict.set(pair,next++);
     else{emit(256);dict.clear();size=9;next=258}
     last=pix[i];
   }
   emit(last);emit(257);if(len)bits.push(acc&255);
   for(let i=0;i<bits.length;i+=255){const a=bits.slice(i,i+255);put(a.length,...a)}
   put(0);
 }
 return {frame,finish(){put(59);return new Blob([Uint8Array.from(out)],{type:'image/gif'})}}
}
