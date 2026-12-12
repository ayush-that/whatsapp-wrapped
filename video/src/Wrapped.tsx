import React from 'react';
import {AbsoluteFill, Easing, Img, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/GoogleSans';
import S from './stats.json';
import P from './people.json';

const font = loadFont('normal', {weights:['500','700'], subsets:['latin']}).fontFamily;
export const FPS=30, TOTAL=14*64;
const ink='#110f18', lime='#ceff40', pink='#ff93d5', blue='#4837f7', milk='#fff9ed', coral='#ff5234';
const fmt=(n:number)=>n.toLocaleString('en-US');
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const clamp=(x:number)=>Math.max(0,Math.min(x,1));
const out=Easing.bezier(.23,1,.32,1), sweep=Easing.bezier(.77,0,.175,1);
const box=(left:number,top:number,width:number,height=width):React.CSSProperties=>({position:'absolute',left,top,width,height});
const cuts=[0,1,2,3,4,6,7,8,10,11,12,13,14];
const bg=[lime,ink,pink,blue,lime,pink,ink,milk,blue,lime,ink,pink,lime];
const fg=[ink,lime,ink,milk,ink,ink,milk,ink,lime,ink,milk,ink];
const replies: [string,number][] = S.dry_top.slice(0,5).map(([w,n])=>[String(w),Number(n)]);
const [word,uses]=replies[0]??['',0];
const wins=replies.length===5 && uses>replies.slice(1).reduce((sum,[,n])=>sum+n,0);
const people: {name:string;total:number;sorry:number;promise:number}[]=P;
const first=people[0];
const emoji: (string|number)[]|undefined=S.emoji[0];
const hour=`${S.peak_hour%12||12} ${S.peak_hour>=12?'pm':'am'}`;
function fitWord(label:string, width:number, maximum:number){
  const units=[...label].reduce((sum,c)=>{
    if(/[iljtfr.]/.test(c)) return sum+.37;
    return sum+(/[a-z]/i.test(c) && !/[wm]/i.test(c) ? .62 : 1);
  },0);
  return Math.min(maximum,width/units);
}

function Poster({frame,i}:{frame:number;i:number}){
  const f=frame-cuts[i]*64+8;
  const enter=(delay=0,duration=14)=>out(clamp((f-delay)/duration));
  const wave=Math.sin(frame*Math.PI/32), hit=Math.exp(-(frame%16)/4);
  const text=(value:React.ReactNode,y:number,size:number,color=fg[i],delay=0,style:React.CSSProperties={})=>{
    const p=i===0?1:enter(delay);
    const label=String(value);
    if (/^[\d,]+$/.test(label)) size=Math.min(size,1740/label.length);
    return <div style={{...box(0,y,1080,size*1.25),whiteSpace:'nowrap',textAlign:'center',fontSize:size,color,letterSpacing:size>130?'-.057em':'-.041em',lineHeight:1,fontWeight:size>130?700:500,clipPath:`inset(0 0 ${100*(1-p)}% 0)`,transform:`translateY(${(1-p)*size*.5}px)`,...style}}>{value}</div>;
  };
  const shine=(x:number,y:number,size:number)=> <Img src={staticFile('glint.png')} style={{...box(x,y,size), transform:`rotate(${frame*1.2}deg) scale(${1+hit*.18})`}}/>;
  const pal=(x:number,y:number,size:number,angle:number,face='smile')=>{
    const blink=1-.95*Math.max(0,1-Math.abs(frame%77-34)/3);
    return <div style={{...box(x,y+size*.025*wave,size),transform:`rotate(${angle+5*wave}deg) scale(${1+hit*.035})`}}>
      <Img src={staticFile('bubble.png')} style={box(0,0,size)}/>
      <svg viewBox="0 0 100 100" style={{...box(0,0,size),fill:ink}}>
        {[40,60].map((cx,k)=><ellipse key={cx} cx={cx+wave*3} cy={38} rx={4.5} ry={10*(face==='wink'&&k===1?.12:blink)}/>)}
        <path d={face==='dry'?'M36 57H64':face==='shock'?'M46 56a4 5 0 1 0 8 0a4 5 0 1 0 -8 0':'M28 50C34 69 66 69 72 50'} stroke={ink} strokeWidth={4} strokeLinecap="round" fill={face==='shock'?ink:'none'}/>
      </svg>
    </div>;
  };
  // A stack of offset silhouettes makes a continuously moving, scalloped tunnel.
  const tunnel=(x:number,y:number,colors:string[],speed=1)=> <svg style={box(0,0,1080,1350)}>
    {range(19).reverse().map(j=>{
      const r=45*(j+f*speed/52)+2;
      return <path key={j} transform={`translate(${x+wave*r*.12} ${y}) rotate(${j*6+f*speed*.65}) scale(${r/100})`} fill={colors[j%colors.length]} d="M0 -100 C22 -151 68 -136 65 -88 C116 -107 144 -60 100 -28 C156 -12 145 45 94 43 C126 90 84 126 45 96 C40 151 -20 151 -29 99 C-75 139 -114 101 -90 55 C-144 62 -163 7 -106 -11 C-155 -43 -124 -97 -73 -79 C-85 -132 -32 -150 0 -100"/>;
    })}
  </svg>;
  const badge=(label:string,x:number,y:number,w:number,angle:number,color:string,fgColor=ink)=> <div style={{...box(x,y,w,102),background:color,borderRadius:90,color:fgColor,transform:`rotate(${angle+wave*2}deg)`,fontSize:Math.min(58,(w-40)*1.3/label.length),whiteSpace:'nowrap',letterSpacing:'-.055em',lineHeight:'98px',textAlign:'center'}}>{label}</div>;
  const scene=()=>{switch(i){
    case 0:return <>
      {tunnel(540,1050,[ink,blue])}
      <div style={{...box(0,0,1080,670),background:lime,borderRadius:'0 0 50% 50% / 0 0 25% 25%'}}/>
      {text('my WhatsApp',55,148)}{text('Wrapped',194,213)}
      {pal(136,397,819,-11)}{shine(39,467,196)}{shine(820,810,238)}
      {badge(String(S.year),757,415,263,10,pink)}
      {badge(word?`“${word}” × ${fmt(uses)}`:`${fmt(S.n)} texts`,221,1150,638,-5,lime)}
    </>;
    case 1:return <>
      {range(15).map(j=><div key={j} style={{...box(-60,1350-j*83-200*enter(j*1.4),1200,520),borderRadius:'50%',background:j%2?blue:ink,transform:`rotate(${wave*12+Math.sin(j*.56+f*.08)*16}deg)`}}/>)}
      <div style={{...box(0,368,1080,560),background:ink,borderRadius:'50%'}}/>
      {text('this year i sent',442,78,milk)}{text(fmt(S.n),515,292,lime,3)}{text('texts.',804,100,milk,6)}{pal(710,75,338,18,'shock')}{shine(65,887,249)}
    </>;
    case 2:return <>
      {text('that’s',90,100)}{text(fmt(S.words),193,246,ink,2)}{text('words.',425,164,ink,5)}
      {range(8).map(j=><div key={j} style={{...box(-60,646+j*106+wave*24,1200,112),background:j%2?ink:blue,transform:`rotate(${(j-4)*3+wave*5}deg) translateY(${(1-enter(j*2))*800}px)`,borderRadius:100}}/>)}
      {pal(248,584,603,11)}{shine(112,706,177)}{shine(781,959,208)}
    </>;
    case 3:return <>
      {text('and somehow',96,112)}{text(`${Math.round(S.dry_pct*100)}%`,169,420,lime,3)}{text('were dry replies.',601,110,milk,6)}
      {pal(112,747,856,0,'dry')}
    </>;
    case 4:if(!word)return <>{text('my longest streak',110,100)}{text(fmt(S.streak),250,388)}{text(S.streak===1?'day':'days',655,139)}{pal(238,805,604,-10)}</>;
    return <>
      {text('my greatest hits',72,120)}
      {replies.map(([w,n],j)=>{
        const p=enter(j*6+4,18), color=[ink,blue,pink,milk,coral][j];
        return <div key={j} style={{...box(56,240+j*173,968,163),background:color,color:j<2?milk:ink,transform:`translateX(${(1-p)*(j%2?110:-110)}%)`,display:'flex',alignItems:'center',justifyContent:'space-between',borderRadius:j%2?'90px 90px 90px 12px':'90px 90px 12px 90px',fontSize:Math.min(109,480/w.length),letterSpacing:'-.06em',padding:'0 65px',boxSizing:'border-box'}}>{w}<span style={{color:j===0?lime:undefined,fontSize:Math.min(80,440/fmt(n).length)}}>× {fmt(n)}</span></div>;
      })}
      {replies.length<4 && pal(258,745,550,-9)}
      {wins && text(`“${word}” beat the other four combined.`,1150,word.length>5?42:54,ink,53)}
    </>;
    case 5:if(!emoji)return <>{text('my camera roll',125,120)}{text(fmt(S.photos),296,340)}{text('photos sent',655,105)}{pal(293,790,500,12)}</>;
    return <>
      {tunnel(540,670,[pink,coral],1.5)}
      {badge('my top emoji',226,116,628,-4,ink,milk)}
      {text(emoji[0],290,688,ink,0,{transform:`rotate(${wave*10}deg) scale(${.91+.09*enter()+.04*hit})`,fontFamily:'Apple Color Emoji',letterSpacing:0})}
      {shine(49,306,234)}{shine(811,763,211)}{badge(`× ${fmt(+emoji[1])}`,256,1100,568,5,lime)}
    </>;
    case 6:return <>
      {text('my busiest hour',112,102)}{text(hour,211,hour.length===5?300:327,pink,4)}
      {S.hours.map((v,j)=>{const h=515*v/Math.max(...S.hours)*enter(j*.8,16);return <div key={j} style={{...box(63+j*40,1160-h,34,h),background:j===S.peak_hour?lime:blue,borderRadius:20}}/>})}
      {text('midnight',1193,42,milk,4,{left:62,textAlign:'left'})}{text('noon',1193,42,milk,4)}{text('11 pm',1193,42,milk,4,{left:-62,textAlign:'right'})}{shine(Math.min(883,Math.max(0,S.peak_hour*40-18)),508,197)}
    </>;
    case 7:if(!first)return <>{text('i texted in',105,121)}{text(fmt(S.chats),250,366)}{text(S.chats===1?'chat':'chats',623,156)}{pal(243,788,566,7)}</>;
    return <>
      {text('my people',85,169,ink,0,{left:50,textAlign:'left'})}{text('messages sent + received',285,54,ink,3,{left:61,textAlign:'left'})}
      {people.map(({name,total},j)=><div key={j} style={{...box(50,411+j*163,980,158),borderTop:'3px solid',display:'flex',alignItems:'center',fontSize:100,letterSpacing:'-.065em',transform:`translateX(${110*(1-enter(8+(4-j)*8))}%)`}}>
        <span style={{minWidth:145,color:blue,fontSize:71}}>0{j+1}</span><span style={{overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',paddingRight:20}}>{name}</span><span style={{marginLeft:'auto',fontSize:72}}>{fmt(total)}</span>
      </div>)}{pal(839,166,209,15,'wink')}
    </>;
    case 8:if(!first)return <>{text('days i texted',100,115)}{text(S.active_days,235,374)}{pal(177,622,725,8)}</>;
    return <>
      {tunnel(540,1030,[blue,ink])}<div style={{...box(0,0,1080,600),background:blue}}/>
      {text('my #1 chat',80,88,milk)}{text(first.name,158,fitWord(first.name,960,377),lime,2)}
      {pal(30,583,594,-18)}{pal(459,672,578,19,'wink')}{shine(443,546,168)}
      {badge(`${fmt(first.total)} messages`,189,1147,702,-4,pink)}
    </>;
    case 9:return <>
      {text(first?'in that chat, i made':'this year i made',93,100)}{text(first?.promise??S.promises,195,466,ink,2)}{text((first?.promise??S.promises)===1?'promise.':'promises.',651,171,ink,5)}
      {pal(26,849,495,-14,'shock')}{badge((first?.sorry??S.sorry)===1?'1 apology.':`${first?.sorry??S.sorry} apologies.`,422,971,621,7,ink,milk)}
    </>;
    case 10:return <>
      {pal(182,95,716,-7,'dry')}{shine(779,180,166)}
      {text('my response',827,133,milk)}{text('to all this?',964,159,pink,6)}
    </>;
    case 11:return <>
      {tunnel(540,675,[pink,coral])}
      <div style={{...box(45,418,990,490),background:lime,borderRadius:'250px 250px 25px 250px',transform:`rotate(${-6+wave*3}deg) scale(${.92+.08*enter()+hit*.025})`}}>
        {text(word?`${word}.`:'…',0,fitWord(`${word}.`,910,378),ink,0,{width:990,height:490,lineHeight:'490px'})}
      </div>{pal(667,118,390,14,'wink')}{shine(44,852,252)}
    </>;
  }};
  return <AbsoluteFill style={{background:bg[i],fontFamily:font,fontWeight:500,color:fg[i],overflow:'hidden'}}>
    {scene()}
  </AbsoluteFill>;
}

export function Wrapped(){
  const frame=useCurrentFrame(), i=cuts.findIndex(b=>b*64>frame)-1;
  const left=cuts[i+1]*64-frame;
  const p=sweep(clamp((9-left)/9));
  const mask=[`circle(${p*76}% at 50% 50%)`,`inset(${100-p*100}% 0 0 0 round ${180*(1-p)}px)`,`circle(${p*119}% at 10% 90%)`];
  return <AbsoluteFill>
    <Poster frame={frame} i={i}/>
    {left<=8 && i!==10 && <AbsoluteFill style={{clipPath:mask[i%3]}}>
      <Poster frame={i===fg.length-1?0:frame} i={(i+1)%fg.length}/>
    </AbsoluteFill>}
    <AbsoluteFill style={{backgroundImage:`url(${staticFile('grain.png')})`,opacity:.095,backgroundPosition:`${frame*79}px ${frame*91}px`,mixBlendMode:'overlay'}}/>
  </AbsoluteFill>;
}
