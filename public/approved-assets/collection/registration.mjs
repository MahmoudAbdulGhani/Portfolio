// Coordinates measured on each existing photograph, not inferred from viewport percentages.
export const crossing={wide:{w:1536,h:1024,x:1231.8,y:571.4,scale:.505},phone:{w:852,h:1846,x:633.2,y:1035.1,scale:.515},detail:{w:680,h:680,x:457,y:201}};
export const beat=phone=>phone?{back:72,front:112,end:280}:{back:88,front:143,end:350};
export function register(r,phone){const p=phone?crossing.phone:crossing.wide,s=r.width/p.w,side=680*s*p.scale*1.16,x=r.left+p.x*s,y=r.top+p.y*r.height/p.h;return{x,y,side,left:x-side*crossing.detail.x/680,top:y-side*crossing.detail.y/680}}
export function strip(cx,cy,angle,reach,thickness){const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a),xx=-v*thickness,yy=u*thickness;return 'polygon('+[[-reach,1],[reach,1],[reach,-1],[-reach,-1]].map(([t,k])=>(cx+t*u+k*xx).toFixed(2)+'px '+(cy+t*v+k*yy).toFixed(2)+'px').join(',')+')'}
