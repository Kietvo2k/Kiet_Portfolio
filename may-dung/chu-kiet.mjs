// chu KIET ve rieng: net thang, day deu, keo dai theo khung ma khong meo net
export function chuKiet(b){ // b: {x:[k0,k1,i0,i1,e0,e1,t0,t1], y0, y1, s (net doc), n (net ngang), mu:[y0,y1,day], cham:[cx,cy,r]}
  const {x,y0,y1,s,n}=b,[k0,k1,i0,i1,e0,e1,t0,t1]=x,H=y1-y0,P=a=>'M'+a.map(p=>p.map(v=>+v.toFixed(1)).join(' ')).join('L')+'Z';
  const kw=k1-k0, a=s*1.08; // K
  const j0=y0+H*.50, j1=y0+H*.74, tay=[[k1-a,y0],[k1+s*.03,y0],[k0+s-1,j1],[k0+s-1,j0]];
  const m=t=>[k1+s*.03+(k0+s-k1-s*.03)*t,y0+(j1-y0)*t]; const dy=s*.12,p=m(.70),q=m(.36); p[1]-=dy; q[1]-=dy;
  const K=P([[k0,y0],[k0+s,y0],[k0+s,y1],[k0,y1]])+P(tay)+P([[p[0],p[1]+dy],p,[q[0]-s*.02,q[1]],[q[0]-s*.02,q[1]+dy],[k1+s*.10,y1],[k1+s*.10-s*1.12,y1]]);
  const I=P([[i0,y0],[i1,y0],[i1,y1],[i0,y1]]);
  const mid=y0+H*.49, E=P([[e0,y0],[e1,y0],[e1,y0+n],[e0+s,y0+n],[e0+s,mid-n/2],[e1-n*.35,mid-n/2],[e1-n*.35,mid+n/2],[e0+s,mid+n/2],[e0+s,y1-n],[e1,y1-n],[e1,y1],[e0,y1]]);
  const [h0,h1,d]=b.mu, ec=(e0+e1)/2, hw=(e1-e0)/2*(b.muw||.92), M=P([[ec-hw,h1],[ec-d*.52,h0],[ec+d*.52,h0],[ec+hw,h1],[ec+hw-d*1.12,h1],[ec,h0+(h1-h0)*.58],[ec-hw+d*1.12,h1]]);
  const tc=(t0+t1)/2, T=P([[t0,y0],[t1,y0],[t1,y0+n],[tc+s/2,y0+n],[tc+s/2,y1],[tc-s/2,y1],[tc-s/2,y0+n],[t0,y0+n]]);
  return {K,I,E,M,T};
}
