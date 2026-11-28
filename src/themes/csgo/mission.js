/** Local HE area damage: covers intersect a screen-space circle, including the objective. */
export function grenadeTargets(point,roster,{radius=180,excluded=new Set()}={}){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isFinite(radius)||radius<0)return [];
  return roster.filter(target=>{
    if(excluded.has(target.id))return false;
    const r=target.coverRect;
    if(!r||!['left','right','top','bottom'].every(key=>Number.isFinite(r[key]))||r.right<r.left||r.bottom<r.top)return false;
    const x=Math.max(r.left,Math.min(point.x,r.right));
    const y=Math.max(r.top,Math.min(point.y,r.bottom));
    return (x-point.x)**2+(y-point.y)**2<=radius**2;
  });
}
