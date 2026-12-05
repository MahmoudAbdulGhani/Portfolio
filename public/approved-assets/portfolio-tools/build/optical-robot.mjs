// Original articulated workshop automaton. Each moving joint is a separate SVG group.
export function opticalRobot({jsx:h,jsxs:g}) {
  const shape=(d,fill,extra={})=>h('path',{d,fill,...extra});
  const ink=(d,stroke,extra={})=>shape(d,'none',{stroke,strokeLinecap:'round',strokeLinejoin:'round',...extra});
  const dot=(cx,cy,r,extra={})=>h('circle',{cx,cy,r,...extra});
  const gradient=(id,colors,coords={})=>g('linearGradient',{id,x1:'0%',y1:'0%',x2:'100%',y2:'100%',...coords,children:colors.map(([offset,stopColor])=>h('stop',{offset,stopColor},offset))});
  return g('svg',{className:'assistant-optical-robot',viewBox:'0 0 150 119',fill:'none','aria-hidden':true,focusable:'false',children:[
    g('defs',{children:[
      gradient('as-bot-enamel',[['0%','#eee1cd'],['36%','#cbb9a0'],['74%','#9a8874'],['100%','#685f61']]),
      gradient('as-bot-alloy',[['0%','#748096'],['45%','#414b5c'],['100%','#242c3a']]),
      gradient('as-bot-copper',[['0%','#f3c39c'],['39%','#c88b69'],['100%','#825044']]),
      gradient('as-bot-visor',[['0%','#4c6069'],['38%','#243642'],['100%','#131b25']])
    ]}),
    h('ellipse',{className:'assistant-robot-shadow',cx:75,cy:107,rx:32,ry:4,fill:'#0e1420',opacity:'.56'}),
    // Stamped feet and articulated ankles anchor the robot.
    shape('M55 95h17l2 10-5 2H50v-4Zm24 0h17l5 8v4H81l-4-2Z','url(#as-bot-alloy)',{stroke:'#818899',strokeWidth:'.8'}),
    ink('M52 103h17m12 0h17','#d3ac8f',{opacity:'.72',strokeWidth:'1'}),
    shape('M59 84h12l-1 15H57Zm20 0h12l2 15H80Z','url(#as-bot-copper)',{stroke:'#373441',strokeWidth:'.9'}),
    g('g',{className:'assistant-robot-suspension',children:[
      // Torso casting, shoulder links, and utility arms.
      g('g',{className:'assistant-robot-arm assistant-robot-arm-left',children:[
        ink('m58 65-12 6-8 17','#222d3c',{strokeWidth:'9'}),
        ink('m57 65-11 6-8 17','#b29a84',{strokeWidth:'3'}),
        dot(47,71,4,{fill:'url(#as-bot-copper)',stroke:'#393746',strokeWidth:'1'}),
        shape('m37 84-5 5 3 7 6-1 4-6-2-3-3 5-3-1 3-4Z','url(#as-bot-enamel)',{stroke:'#292c37',strokeWidth:'.9'})
      ]}),
      g('g',{className:'assistant-robot-arm assistant-robot-arm-right',children:[
        ink('m92 65 12 5 8 16','#232d3d',{strokeWidth:'9'}),
        ink('m93 65 11 5 8 16','#b29a84',{strokeWidth:'3'}),
        dot(104,70,4,{fill:'url(#as-bot-copper)',stroke:'#393746',strokeWidth:'1'}),
        shape('m111 84 6 2 3 7-4 3-5-1-2-6 3-2 2 5 3-1-3-4Z','url(#as-bot-enamel)',{stroke:'#292c37',strokeWidth:'.9'})
      ]}),
      shape('M61 57q12-5 28 0l8 12-3 17-10 7H65L55 85l-3-16Z','url(#as-bot-alloy)',{stroke:'#8e8590',strokeWidth:'1'}),
      shape('M60 64q15-5 29 0l4 8-4 12-8 5H67l-7-5-4-12Z','url(#as-bot-enamel)',{stroke:'#3b3944',strokeWidth:'1'}),
      shape('M66 70h16l5 4-2 8H64l-3-8Z','#273142',{stroke:'#69646b',strokeWidth:'.7'}),
      ink('M66 78h16','#8b6b62',{strokeWidth:'1'}),
      shape('M68 73h12l2 1.8-2 1.8H68Z','#e4aa83',{className:'assistant-robot-signal'}),
      dot(56,68,2.2,{fill:'#dfab88'}),dot(94,68,2.2,{fill:'#dfab88'}),
      // The neck nods on answers; the head scans independently throughout.
      g('g',{className:'assistant-robot-reaction',children:[
        g('g',{className:'assistant-robot-head',children:[
          shape('M68 53h13l3 11H65Z','url(#as-bot-copper)',{stroke:'#383744',strokeWidth:'.85'}),
          ink('M70 57h9m-10 3h11','#92705f',{strokeWidth:'.85'}),
          shape('M44 31 56 23h34l13 9-6 20-13 6H56L43 49Z','url(#as-bot-alloy)',{stroke:'#a8a7a7',strokeWidth:'.9'}),
          shape('M54 27q3-3 9-3h26q7 0 11 6l6 9-2 11-10 6H59l-9-7-1-12Z','url(#as-bot-enamel)',{stroke:'#42434e',strokeWidth:'1'}),
          ink('m56 29 7-3h25l6 2','#f6e5c8',{strokeWidth:'1.15',opacity:'.83'}),
          shape('M58 32h34q6 0 8 5l1 7q0 6-7 7H60q-7 0-7-6v-7q1-6 5-6Z','url(#as-bot-visor)',{stroke:'#443c40',strokeWidth:'1'}),
          ink('M58 35h32q6 0 7 3','#9eafae',{strokeWidth:'.8',opacity:'.68'}),
          g('g',{className:'assistant-robot-iris',children:[
            h('rect',{x:63,y:39,width:7,height:5,rx:2,fill:'#f7d3a4',className:'assistant-robot-eye'}),
            h('rect',{x:84,y:39,width:7,height:5,rx:2,fill:'#f7d3a4',className:'assistant-robot-eye'})
          ]}),
          ink('M73 48h8','#889ca3',{strokeWidth:'.75',opacity:'.6'}),
          pathBadge(h),
          dot(47,44,3,{fill:'url(#as-bot-copper)',stroke:'#3e3a44',strokeWidth:'.8'})
        ]})
      ]})
    ]})
  ]});
}
function pathBadge(h) {
  return h('path',{d:'m98 30 8 1 5 6v10l-5 5-7 1 5-8-1-7Z',fill:'url(#as-bot-copper)',stroke:'#5a4646',strokeWidth:'.85'});
}
