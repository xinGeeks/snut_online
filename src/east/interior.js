// Local ray / box intersection for a shallow classroom or an entire lobby.
// A bank of entrance doors shares a single aperture behind the metal mullions.
export const interior=`
  float inset(vec2 v,vec2 halfSize,float blur){
    vec2 d=abs(v)-halfSize;
    return 1.-smoothstep(-blur,blur,max(d.x,d.y));
  }
  vec3 roomView(vec2 uv,vec2 span,vec3 ray,float seed,bool lobby){
    float halfWidth=lobby?span.x*.5+1.05:max(2.15,span.x*.88);
    float height=span.y+(lobby?.24:1.34);
    float depth=lobby?9.4:5.75;
    vec3 pos=vec3((uv.x-.5)*span.x,uv.y*span.y+(lobby?0.:.92),0.);
    vec3 extent=vec3(halfWidth*sign(ray.x),ray.y>0.?height:0.,depth);
    vec3 farT=abs(extent-pos)/max(abs(ray),vec3(.0001));
    float t=min(farT.x,min(farT.y,farT.z));
    vec3 q=pos+ray*t;
    float aa=clamp(length(fwidth(q))*.38,.008,.22);
    float side=halfWidth-abs(q.x);
    vec3 color;
    if(farT.y==t){
      vec2 tile=q.xz/vec2(.89,.89);
      vec2 g=abs(fract(tile+.5)-.5);
      float grout=1.-smoothstep(.003,.01+aa,min(g.x,g.y));
      if(ray.y>0.){
        vec2 p=mod(q.xz+vec2(1.5,0.),vec2(3.,2.75))-vec2(1.5,1.375);
        float light=inset(p,vec2(.68,.108),aa);
        color=vec3(.13,.14,.146)*(.9-.38*grout);
        color+=vec3(1.,.944,.81)*(.64*light+.096*exp(-1.6*dot(p,p)))*(lobby||seed>.48?1.:.13);
      }else{
        color=vec3(.167,.151,.13)*(.84-.26*grout);
        color*=.67+.33*smoothstep(.0,.62,side);
        color+=vec3(.054,.062,.067)*exp(-q.z*.5);
        color*=1.-.76*inset(q.xz-vec2(0.,1.08),vec2(halfWidth*.64,.81),aa);
      }
    }else{
      bool back=farT.z==t;
      float along=back?q.x:q.z-depth*.5;
      vec2 wall=vec2(along,q.y);
      color=mix(vec3(.102,.088,.073),vec3(.215,.201,.172),smoothstep(1.06,1.09,q.y));
      color*=.48+.52*smoothstep(.0,.51,min(q.y,height-q.y));
      if(q.y<.19)color*=.22;
      if(lobby){
        vec2 panel=vec2(mod(along+1.5,3.)-1.5,q.y-1.92);
        float board=inset(panel,vec2(.82,.58),aa);
        vec3 boardColor=mix(vec3(.084,.139,.153),vec3(.41,.36,.276),step(.37,panel.y));
        color=mix(color,boardColor,board);
        if(back){
          float opening=inset(wall-vec2(0.,1.63),vec2(1.81,1.63),aa);
          float trim=inset(wall-vec2(0.,1.64),vec2(1.97,1.72),aa);
          color=mix(color,vec3(.046,.042,.038),trim);
          vec3 corridor=vec3(.019,.031,.036);
          corridor+=vec3(.27,.36,.4)*inset(wall-vec2(0.,1.75),vec2(1.2,.87),aa)*smoothstep(.025,.06,abs(q.x));
          color=mix(color,corridor,opening);
        }
      }else{
        if(back)color=mix(color,vec3(.021,.053,.051),inset(wall-vec2(.0,1.88),vec2(1.72,.7),aa));
        else color*=1.-.75*inset(wall-vec2(.28,1.29),vec2(.68,1.29),aa);
      }
    }
    if(lobby){
      // A second depth plane gives the columns a different parallax from the end wall.
      vec2 pillar=pos.xy+ray.xy*(4.18/ray.z);
      float offset=abs(pillar.x)-halfWidth*.62;
      float column=step(4.18,q.z)*inset(vec2(offset,pillar.y-height*.5),vec2(.28,height*.5),.018);
      color=mix(color,vec3(.215,.188,.156)*(.77+.26*offset)*smoothstep(.0,.42,pillar.y),column);
    }
    return color*(lobby?.67:.28+.15*seed)*(.99-.48*q.z/depth);
  }
`
