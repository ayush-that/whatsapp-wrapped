import React from 'react';
import {AbsoluteFill, Easing, interpolate, Series, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadDisplay} from '@remotion/google-fonts/GoogleSans';
import {loadFont as loadHand} from '@remotion/google-fonts/Caveat';
import S from './stats.json';
import P from './people.json';

const display = loadDisplay('normal', {weights: ['400', '500'], subsets: ['latin']}).fontFamily;
const hand = loadHand('normal', {weights: ['600', '700'], subsets: ['latin']}).fontFamily;

export const FPS = 30;
const SCENE = 78; // 2.6 s
const C = {ink: '#0f1419', paper: '#f7f5ef', y: '#ffd400', p: '#f91880', b: '#1d9bf0', o: '#ff7a00', g: '#00ba7c', v: '#7856ff', w: '#ffffff'};
const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

const Offset = React.createContext(0);
const useT = () => {
  const f = useCurrentFrame() + React.useContext(Offset);
  const {fps} = useVideoConfig();
  const pop = (delay: number, damping = 12) => spring({frame: f - delay, fps, config: {damping, mass: 0.7}});
  const lin = (a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  return {f, pop, lin};
};

const Count: React.FC<{to: number; start?: number; dur?: number; suffix?: string; decimals?: number}> = ({to, start = 4, dur = 30, suffix = '', decimals = 0}) => {
  const {lin} = useT();
  const v = to * lin(start, start + dur);
  return <>{decimals ? v.toFixed(decimals) : fmt(v)}{suffix}</>;
};

// ---------- decorations (original SVG shapes) ----------
const Burst: React.FC<{size: number; color: string; points?: number; x: number; y: number; spin?: number; children?: React.ReactNode}> = ({size, color, points = 14, x, y, spin = 0.6, children}) => {
  const {f, pop} = useT();
  const pts = Array.from({length: points * 2}, (_, i) => {
    const r = i % 2 ? size * 0.36 : size / 2;
    const a = (Math.PI * i) / points;
    return `${size / 2 + r * Math.cos(a)},${size / 2 + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <div style={{position: 'absolute', left: x, top: y, width: size, height: size, transform: `scale(${pop(6)})`}}>
      <svg width={size} height={size} style={{position: 'absolute', transform: `rotate(${f * spin}deg)`}}>
        <polygon points={pts} fill={color} />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>{children}</div>
    </div>
  );
};

const Squiggle: React.FC<{x: number; y: number; w: number; color: string; delay?: number; rot?: number}> = ({x, y, w, color, delay = 10, rot = 0}) => {
  const {lin} = useT();
  const d = Array.from({length: 9}, (_, i) => `${i === 0 ? 'M' : 'Q'} ${i === 0 ? 0 : (i - 0.5) * (w / 8)} ${i === 0 ? 20 : i % 2 ? 0 : 40} ${i * (w / 8)} 20`).join(' ');
  const len = w * 1.6;
  return (
    <svg width={w} height={44} style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)`, overflow: 'visible'}}>
      <path d={d} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - lin(delay, delay + 18))} />
    </svg>
  );
};

const Arrow: React.FC<{x: number; y: number; color: string; delay?: number; flip?: boolean}> = ({x, y, color, delay = 14, flip}) => {
  const {lin} = useT();
  const p = lin(delay, delay + 14);
  return (
    <svg width={170} height={120} style={{position: 'absolute', left: x, top: y, transform: flip ? 'scaleX(-1)' : undefined, overflow: 'visible'}}>
      <path d="M10 10 C 60 100, 120 100, 150 60" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={240} strokeDashoffset={240 * (1 - p)} />
      <path d="M128 50 L152 58 L146 84" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={p > 0.9 ? 1 : 0} />
    </svg>
  );
};

const Spotlights: React.FC<{color: string}> = ({color}) => {
  const {f} = useT();
  return (
    <svg width={1080} height={1350} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${s * 18 + Math.sin(f / 14 + s) * 9} ${540 + s * 420} -60)`}>
          <polygon points={`${540 + s * 420},-60 ${540 + s * 420 - 230},1350 ${540 + s * 420 + 230},1350`} fill="url(#beam)" />
        </g>
      ))}
    </svg>
  );
};

const Blob: React.FC<{x: number; y: number; r: number; color: string; o?: number}> = ({x, y, r, color, o = 1}) => {
  const {f, pop} = useT();
  const k = (i: number) => r * (1 + 0.08 * Math.sin(f / 9 + i));
  const pts = Array.from({length: 8}, (_, i) => {
    const a = (Math.PI * 2 * i) / 8;
    return [x + k(i) * Math.cos(a), y + k(i) * Math.sin(a)];
  });
  const d = pts.map((p, i) => {
    const n = pts[(i + 1) % 8];
    return `${i === 0 ? `M ${(p[0] + n[0]) / 2} ${(p[1] + n[1]) / 2}` : ''} Q ${n[0]} ${n[1]} ${(n[0] + pts[(i + 2) % 8][0]) / 2} ${(n[1] + pts[(i + 2) % 8][1]) / 2}`;
  }).join(' ');
  return (
    <svg width={1080} height={1350} style={{position: 'absolute', inset: 0, opacity: o, transform: `scale(${0.6 + 0.4 * pop(0)})`, transformOrigin: `${x}px ${y}px`}}>
      <path d={d} fill={color} />
    </svg>
  );
};

const Grain: React.FC = () => {
  const {f} = useT();
  return (
    <svg width={1080} height={1350} style={{position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: 0.35, pointerEvents: 'none'}}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(f / 2)} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={1080} height={1350} filter="url(#grain)" />
    </svg>
  );
};

const Marquee: React.FC<{text: string; y: number; bg: string; color: string; rot?: number; speed?: number}> = ({text, y, bg, color, rot = -6, speed = 6}) => {
  const {f} = useT();
  const item = `${text}  ✺  `;
  return (
    <div style={{position: 'absolute', left: -200, top: y, width: 1480, background: bg, color, transform: `rotate(${rot}deg)`, overflow: 'hidden', padding: '16px 0', boxShadow: '0 8px 0 rgba(15,20,25,0.25)'}}>
      <div style={{whiteSpace: 'nowrap', fontSize: 54, fontWeight: 500, letterSpacing: -1, transform: `translateX(${-((f * speed) % 700)}px)`}}>{item.repeat(10)}</div>
    </div>
  );
};

const Words: React.FC<{words: [string, string][]; y: number; size: number; delay?: number; gap?: number}> = ({words, y, size, delay = 2, gap = 5}) => {
  const {pop} = useT();
  return (
    <div style={{position: 'absolute', left: 70, top: y}}>
      {words.map(([w, c], i) => {
        const s = pop(delay + i * gap, 10);
        return (
          <div key={i} style={{fontSize: size, fontWeight: 500, lineHeight: 0.9, letterSpacing: `-0.035em`, color: c, transform: `translateX(${(1 - s) * -120}px) skewX(${(1 - s) * -12}deg)`, opacity: Math.min(1, s * 1.5)}}>{w}</div>
        );
      })}
    </div>
  );
};

// ---------- layout helpers ----------
const Card: React.FC<{bg: string; children: React.ReactNode}> = ({bg, children}) => {
  const {f} = useT();
  const enter = React.useContext(Offset) ? 0 : interpolate(f, [0, 9], [1, 0], {extrapolateRight: 'clamp', easing: ease});
  return (
    <AbsoluteFill style={{background: bg, transform: `translateY(${enter * 1350}px)`, overflow: 'hidden', fontFamily: display, color: C.ink}}>
      {children}
    </AbsoluteFill>
  );
};

const Big: React.FC<{children: React.ReactNode; size: number; x?: number; y: number; delay?: number; color?: string; tilt?: number; weight?: number}> = ({children, size, x = 70, y, delay = 4, color, tilt = 0, weight = 500}) => {
  const {pop} = useT();
  const s = pop(delay, 11);
  return (
    <div style={{position: 'absolute', left: x, top: y, fontSize: size, fontWeight: weight, lineHeight: 0.92, letterSpacing: `-0.035em`, color, transform: `translateY(${(1 - s) * 80}px) rotate(${tilt}deg)`, opacity: Math.min(1, s * 1.4), whiteSpace: 'pre'}}>
      {children}
    </div>
  );
};

const Note: React.FC<{children: React.ReactNode; x: number; y: number; size?: number; color?: string; delay?: number; rot?: number}> = ({children, x, y, size = 58, color = C.ink, delay = 16, rot = -4}) => {
  const {pop} = useT();
  const s = pop(delay, 14);
  return (
    <div style={{position: 'absolute', left: x, top: y, fontFamily: hand, fontWeight: 600, fontSize: size, color, transform: `rotate(${rot}deg) scale(${0.8 + 0.2 * s})`, opacity: s, lineHeight: 1}}>
      {children}
    </div>
  );
};

const Tag: React.FC<{children: React.ReactNode; color?: string; bg?: string}> = ({children, color = C.ink, bg = 'transparent'}) => (
  <div style={{position: 'absolute', left: 70, top: 70, fontSize: 34, fontWeight: 500, color, background: bg, padding: bg === 'transparent' ? 0 : '8px 18px', borderRadius: 40, letterSpacing: -0.5}}>{children}</div>
);

const Chip: React.FC<{children: React.ReactNode; x: number; y: number; bg: string; color?: string; delay: number; rot?: number}> = ({children, x, y, bg, color = C.ink, delay, rot = 0}) => {
  const {pop} = useT();
  const s = pop(delay, 9);
  return (
    <div style={{position: 'absolute', left: x, top: y, background: bg, color, borderRadius: 999, padding: '22px 38px', fontSize: 52, fontWeight: 500, letterSpacing: -1.5, transform: `scale(${s}) rotate(${rot}deg)`, boxShadow: '0 10px 0 rgba(15,20,25,0.18)'}}>
      {children}
    </div>
  );
};

// ---------- scenes ----------
const Cover = () => (
  <Card bg={C.y}>
    <Blob x={900} y={240} r={240} color={C.p} />
    <Blob x={120} y={1240} r={220} color={C.b} />
    <Tag bg={C.ink} color={C.y}>{S.year}</Tag>
    <Words y={300} size={200} words={[['my', C.ink], ['whatsapp', C.ink], ['wrapped', C.p]]} delay={3} gap={6} />
    <Marquee text={`${fmt(S.n)} TEXTS · ${S.active_days} DAYS · ${S.year} WRAPPED`} y={1010} bg={C.ink} color={C.y} rot={-5} />
    <Note x={80} y={890} size={70} delay={22}>{`said "${(S.dry_top as [string, number][])[0][0]}" ${fmt((S.dry_top as [string, number][])[0][1])} times`}</Note>
  </Card>
);

const TopPeople = () => {
  const {pop} = useT();
  const people = P as {name: string; total: number}[];
  const mx = people[0].total;
  const cols = [C.y, C.p, C.b, C.g, C.o];
  return (
    <Card bg={C.ink}>
      <Tag color={C.y}>my top 5 people</Tag>
      <Big size={110} y={140} color={C.w}>{'who I couldn\'t\nstop texting'}</Big>
      {people.map((pp, i) => {
        const s = pop(10 + i * 5, 12);
        const y = 450 + i * 160;
        return (
          <div key={i} style={{position: 'absolute', left: 70, top: y, width: 940, height: 140, transform: `translateX(${(1 - s) * 900}px)`}}>
            <div style={{position: 'absolute', left: 0, top: -10, fontSize: 140, fontWeight: 500, color: 'transparent', WebkitTextStroke: `4px ${cols[i]}`, lineHeight: 1}}>{i + 1}</div>
            <div style={{position: 'absolute', left: 130, top: 6, fontSize: 70, fontWeight: 500, color: C.w, letterSpacing: -2}}>{pp.name}</div>
            <div style={{position: 'absolute', left: 130, top: 92, height: 22, width: 600 * (pp.total / mx) * s, background: cols[i], borderRadius: 11}} />
            <div style={{position: 'absolute', right: 0, top: 22, fontSize: 46, fontWeight: 500, color: cols[i]}}>{fmt(pp.total)}</div>
          </div>
        );
      })}
      <Note x={600} y={1240} color={C.w} delay={40} size={50}>messages, both ways</Note>
    </Card>
  );
};

const Person1 = () => {
  const {f, pop} = useT();
  const p1 = (P as {name: string; total: number; promise: number; funny_pct: number; sorry: number}[])[0];
  const size = p1.name.length > 7 ? 190 : 260;
  return (
    <Card bg={C.p}>
      <svg width={1080} height={1350} style={{position: 'absolute', inset: 0}}>
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} cx={540} cy={560} r={(120 + k * 150 + (f * 2) % 150) * pop(0)} fill="none" stroke={C.y} strokeWidth={6} opacity={0.5 - k * 0.1} />
        ))}
      </svg>
      <Tag color={C.w}>my #1 person this year</Tag>
      <div style={{position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', fontSize: size, fontWeight: 500, color: C.w, letterSpacing: `-0.035em`, transform: `scale(${pop(6, 9)}) rotate(-3deg)`, textShadow: `10px 10px 0 ${C.ink}`}}>{p1.name}</div>
      <Burst size={300} color={C.y} x={720} y={160} spin={0.7}>
        <div style={{fontWeight: 500, fontSize: 52, color: C.ink, lineHeight: 0.95}}><Count to={p1.total} start={12} dur={22} /><div style={{fontSize: 28}}>messages</div></div>
      </Burst>
      <Note x={80} y={900} color={C.w} delay={22} size={64} rot={-3}>{`${p1.promise} promises to do it later`}</Note>
      <Note x={80} y={1000} color={C.ink} delay={30} size={64} rot={2}>{`${p1.sorry} apologies. they stayed anyway.`}</Note>
      <Arrow x={760} y={1080} color={C.w} delay={36} flip />
    </Card>
  );
};

const EveryDay = () => {
  const {lin} = useT();
  const shown = Math.floor(S.active_days * lin(8, 50));
  return (
    <Card bg={C.b}>
      <Tag color={C.w}>streak check</Tag>
      <Big size={210} y={150} color={C.w}>{S.active_days}/{S.days_so_far}</Big>
      <Big size={64} y={370} color={C.w} delay={10} weight={500}>{S.active_days >= S.days_so_far ? 'days I texted someone.\nevery. single. day.' : `days I texted someone.\nlongest streak: ${S.streak} days`}</Big>
      <svg width={940} height={560} style={{position: 'absolute', left: 70, top: 600}}>
        {Array.from({length: S.active_days}, (_, i) => (
          <rect key={i} x={(i % 25) * 37.6} y={Math.floor(i / 25) * 38} width={30} height={30} rx={8} fill={i < shown ? C.y : 'rgba(255,255,255,0.18)'} />
        ))}
      </svg>
      <Note x={560} y={1200} color={C.w} delay={40}>touch grass? never heard of her</Note>
    </Card>
  );
};

const Numbers = () => (
  <Card bg={C.paper}>
    <Tag>the usual numbers</Tag>
    <Big size={200} y={150} delay={3}><Count to={S.words} start={4} dur={28} /></Big>
    <Big size={58} y={360} delay={8} weight={500}>words typed</Big>
    <Note x={520} y={360} delay={20} color={C.p}>≈ {Math.round(S.words / 90000)} whole novels</Note>
    <Squiggle x={70} y={470} w={560} color={C.p} delay={14} />
    <Chip x={70} y={600} bg={C.y} delay={18} rot={-3}>{fmt(S.chats)} chats</Chip>
    <Chip x={460} y={740} bg={C.g} color={C.w} delay={24} rot={4}>{fmt(S.photos)} photos</Chip>
    <Chip x={120} y={900} bg={C.v} color={C.w} delay={30} rot={-2}>{fmt(S.stickers)} stickers</Chip>
    <Burst size={240} color={C.o} x={760} y={1020} spin={-0.8}>
      <div style={{fontWeight: 500, fontSize: 44, color: C.ink}}>{fmt(S.people)}<div style={{fontSize: 26}}>people</div></div>
    </Burst>
  </Card>
);

const Emoji = () => {
  const {f, pop} = useT();
  const [e1, e2, e3] = S.emoji as [string, number][];
  const bounce = Math.abs(Math.sin(f / 7)) * 24;
  return (
    <Card bg={C.p}>
      <Blob x={540} y={520} r={330} color={C.y} />
      <Tag color={C.w}>my emoji of the year</Tag>
      <div style={{position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontSize: 380, transform: `translateY(${-bounce}px) scale(${pop(4, 8)})`}}>{e1[0]}</div>
      <Big size={110} y={760} x={0} color={C.w} delay={10}><div style={{width: 1080, textAlign: 'center'}}><Count to={e1[1]} start={8} dur={24} /> times</div></Big>
      <div style={{position: 'absolute', top: 960, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 140}}>
        {([e2, e3].filter(Boolean) as [string, number][]).map(([e, n], i) => (
          <div key={e} style={{textAlign: 'center', transform: `scale(${pop(20 + i * 6, 9)})`, color: C.w}}>
            <div style={{fontSize: 150}}>{e}</div>
            <div style={{fontSize: 46, fontWeight: 500}}>{fmt(n)}</div>
          </div>
        ))}
      </div>
      <Note x={560} y={1235} color={C.w} delay={30} rot={-5} size={52}>crying, but make it fun</Note>
    </Card>
  );
};

const Vibe = () => {
  const {lin, pop} = useT();
  const p = lin(6, 40);
  const R = 210, CIRC = 2 * Math.PI * R;
  const cols = [C.y, C.p, C.o, C.v, C.b, C.w];
  const vibes = S.vibes as [string, number][];
  let acc = 0;
  return (
    <Card bg={C.g}>
      <Tag color={C.w}>{`${Math.round(S.chill_pct * 100)}% of the time: just chilling. the rest:`}</Tag>
      <Big size={190} y={130} color={C.w}>{S.top_vibe.toUpperCase()}</Big>
      <svg width={540} height={540} style={{position: 'absolute', left: 270, top: 360, transform: 'rotate(-90deg)'}}>
        {vibes.map(([v, share], i) => {
          const seg = share * CIRC * p;
          const el = <circle key={v} cx={270} cy={270} r={R} fill="none" stroke={cols[i]} strokeWidth={100} strokeDasharray={`${seg} ${CIRC}`} strokeDashoffset={-acc * p} />;
          acc += share * CIRC;
          return el;
        })}
      </svg>
      <Big size={110} y={580} x={0} color={C.ink} delay={14}><div style={{width: 1080, textAlign: 'center'}}><Count to={vibes[0][1] * 100} start={10} dur={26} suffix="%" /></div></Big>
      {vibes.map(([v, share], i) => {
        const s = pop(18 + i * 3, 12);
        const x = 110 + (i % 2) * 470, y = 925 + Math.floor(i / 2) * 82;
        return (
          <div key={v} style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 16, opacity: s, transform: `translateY(${(1 - s) * 20}px)`}}>
            <div style={{width: 40, height: 40, borderRadius: 12, background: cols[i], border: `3px solid ${C.ink}`}} />
            <div style={{fontSize: 44, fontWeight: 500, color: C.ink, letterSpacing: -1}}>{v}</div>
            <div style={{fontSize: 40, fontWeight: 500, color: C.w}}>{Math.round(share * 100) || '<1'}%</div>
          </div>
        );
      })}
      <Note x={70} y={1195} color={C.w} delay={34} size={56}>professional clown, part-time stressed</Note>
    </Card>
  );
};

const Dry = () => {
  const {pop} = useT();
  const top = S.dry_top as [string, number][];
  return (
    <Card bg={C.ink}>
      <Tag color={C.y}>certified dry texter?</Tag>
      <Big size={300} y={130} color={C.y}><Count to={S.dry_pct * 100} start={4} dur={24} suffix="%" /></Big>
      <Big size={62} y={460} color={C.w} delay={10} weight={500}>{'of my texts were\nlow effort replies'}</Big>
      <Big size={40} y={640} color={C.w} delay={12} weight={500}>my most used ones:</Big>
      {top.map(([w, n], i) => (
        <div key={w} style={{position: 'absolute', left: 70 + (i % 2) * 480, top: 720 + Math.floor(i / 2) * 150, background: i === 0 ? C.g : '#2f3336', color: C.w, fontSize: 56, fontWeight: 500, padding: '16px 34px', borderRadius: 40, transform: `scale(${pop(14 + i * 4, 9)}) rotate(${(i % 2 ? 2 : -2)}deg)`, display: 'flex', gap: 22, alignItems: 'baseline'}}>
          {w}<span style={{fontSize: 36, opacity: 0.75}}>×{fmt(n)}</span>
        </div>
      ))}
      <Note x={70} y={1200} color={C.y} delay={40} size={60}>{`"${top[0][0]}" ${fmt(top[0][1])} times. iconic.`}</Note>
    </Card>
  );
};

const Receipts = () => {
  const {lin} = useT();
  const unroll = lin(4, 26);
  const zig = Array.from({length: 23}, (_, i) => `${i * 40},${i % 2 ? 20 : 0}`).join(' ');
  return (
    <Card bg={C.o}>
      <Tag color={C.w}>receipts</Tag>
      <div style={{position: 'absolute', left: 100, top: 160, width: 880, height: 930 * unroll, overflow: 'hidden', background: C.paper, boxShadow: '0 20px 0 rgba(15,20,25,0.2)'}}>
        <div style={{padding: '50px 60px', fontFamily: display}}>
          <div style={{fontSize: 40, fontWeight: 500, letterSpacing: 4, textAlign: 'center'}}>WHATSAPP · {S.year}</div>
          <div style={{borderTop: `5px dashed ${C.ink}`, margin: '30px 0'}} />
          <div style={{fontSize: 46, fontWeight: 500}}>promises to do it later</div>
          <div style={{fontSize: 190, fontWeight: 500, letterSpacing: -8, lineHeight: 1}}><Count to={S.promises} start={14} dur={22} /></div>
          <div style={{borderTop: `5px dashed ${C.ink}`, margin: '30px 0'}} />
          <div style={{fontSize: 46, fontWeight: 500}}>apologies</div>
          <div style={{fontSize: 190, fontWeight: 500, letterSpacing: -8, lineHeight: 1}}><Count to={S.sorry} start={22} dur={20} /></div>
          <div style={{borderTop: `5px dashed ${C.ink}`, margin: '30px 0'}} />
          <div style={{fontSize: 52, fontWeight: 500, letterSpacing: '-0.03em', background: C.y, margin: '0 -20px', padding: '14px 20px', borderRadius: 14}}>{Math.round(S.promises / S.sorry)} promises for every 1 sorry</div>
        </div>
        <svg width={880} height={22} style={{position: 'absolute', bottom: 0}}><polyline points={zig} fill={C.o} /></svg>
      </div>
    </Card>
  );
};

const Peak = () => {
  const {lin} = useT();
  const g = lin(8, 36);
  const mx = Math.max(...S.hours);
  const hr = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  return (
    <Card bg={C.v}>
      <Spotlights color={C.p} />
      <Tag color={C.w}>prime time</Tag>
      <Big size={250} y={150} color={C.w}>{hr(S.peak_hour)}</Big>
      <Big size={58} y={420} color={C.w} delay={10} weight={500}>is when I text the most</Big>
      <svg width={940} height={380} style={{position: 'absolute', left: 70, top: 560}}>
        {S.hours.map((v: number, h: number) => {
          const hh = (v / mx) * 340 * g;
          return <rect key={h} x={h * 39.2} y={360 - hh} width={30} height={hh} rx={8} fill={h === S.peak_hour ? C.y : 'rgba(255,255,255,0.45)'} />;
        })}
      </svg>
      <Big size={60} y={1000} color={C.y} delay={24}><Count to={S.late_work_pct * 100} start={24} dur={18} suffix="%" /></Big>
      <Big size={48} y={1075} color={C.w} delay={26} weight={500}>{'of my 12–5 AM texts were about work.\nsend help.'}</Big>
    </Card>
  );
};

const BusyDay = () => {
  const d = new Date(S.busy_day + 'T12:00:00');
  const label = d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}).toUpperCase();
  return (
    <Card bg={C.y}>
      <Blob x={900} y={1150} r={260} color={C.g} />
      <Tag>the day I didn't put my phone down</Tag>
      <Big size={250} y={160}>{label}</Big>
      <Big size={120} y={420} delay={8} color={C.p}><Count to={S.busy_day_n} start={8} dur={22} /> texts</Big>
      <Squiggle x={70} y={560} w={620} color={C.ink} delay={16} />
      <Big size={64} y={720} delay={20} weight={500}>and overall,</Big>
      <Big size={190} y={800} delay={24}><Count to={S.work_pct * 100} start={24} dur={18} suffix="%" /></Big>
      <Big size={56} y={990} delay={28} weight={500}>of my texts were about work or money</Big>
      <Note x={70} y={1100} delay={36} size={64} color={C.ink}>hustle culture 👀</Note>
    </Card>
  );
};

const Summary = () => {
  const {pop} = useT();
  const p1 = (P as {name: string}[])[0];
  const e1 = (S.emoji as [string, number][])[0];
  const box = [
    ['#1 person', p1.name, C.p],
    ['top emoji', `${e1[0]} ×${fmt(e1[1])}`, C.y],
    ['vibe', S.top_vibe, C.g],
    ['texts sent', fmt(S.n), C.b],
    ['streak', `${S.streak} days`, C.o],
    ['dry texter', `${Math.round(S.dry_pct * 100)}%`, C.v],
  ];
  return (
    <Card bg={C.ink}>
      <Marquee text={`${S.year} WRAPPED · ${S.year} WRAPPED`} y={60} bg={C.y} color={C.ink} rot={-3} speed={7} />
      <Big size={90} y={230} color={C.w}>{`my ${S.year}, in one card`}</Big>
      {box.map(([label, val, col], i) => {
        const s = pop(8 + i * 4, 11);
        const x = 70 + (i % 2) * 480, y = 400 + Math.floor(i / 2) * 250;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: 460, height: 225, background: col as string, borderRadius: 34, padding: '26px 30px', transform: `scale(${s}) rotate(${(i % 2 ? 1.5 : -1.5)}deg)`, boxShadow: '0 10px 0 rgba(255,255,255,0.12)'}}>
            <div style={{fontSize: 32, fontWeight: 500, color: C.ink, opacity: 0.75}}>{label}</div>
            <div style={{fontSize: (val as string).length > 9 ? 68 : 86, fontWeight: 500, color: C.ink, letterSpacing: -2, marginTop: 18, lineHeight: 1}}>{val}</div>
          </div>
        );
      })}
      <Note x={70} y={1170} color={C.y} delay={36} size={80} rot={-4}>see you in {S.year + 1}</Note>
      <Burst size={220} color={C.p} x={800} y={1100} spin={0.5}>
        <div style={{fontWeight: 500, fontSize: 36, color: C.w, lineHeight: 1}}>that's<br />a wrap</div>
      </Burst>
    </Card>
  );
};

const SettledCover = () => <Offset.Provider value={45}><Cover /></Offset.Provider>;
const SCENES = [SettledCover, EveryDay, TopPeople, Person1, Emoji, Vibe, Dry, Receipts, Peak, Summary];
export const TOTAL = SCENES.length * SCENE + 30;

export const Wrapped: React.FC = () => (
  <AbsoluteFill style={{background: C.ink}}>
    <Series>
      {SCENES.map((Scene, i) => (
        <Series.Sequence key={i} durationInFrames={i === SCENES.length - 1 ? SCENE + 30 : SCENE}>
          <Scene />
        </Series.Sequence>
      ))}
    </Series>
    <Grain />
  </AbsoluteFill>
);
