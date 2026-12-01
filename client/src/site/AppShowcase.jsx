import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import StoreButtons from '../components/StoreButtons.jsx';
import phoneHome from '../assets/app/phone-home.webp';
import phoneSkin from '../assets/app/phone-skin.webp';
import phoneMetrics from '../assets/app/phone-metrics.webp';
import phoneScan from '../assets/app/phone-scan.webp';
import phoneCalendar from '../assets/app/phone-calendar.webp';
import './app-showcase.css';

const E = [0.22, 1, 0.36, 1];

/* each column shows the screens in its own order, repeated, so the wall never shows a gap */
/* positions in screen heights (vh): where each column starts, where it glides to, and where it leaves the screen */
const COLS = [
  { list: [phoneMetrics, phoneHome, phoneCalendar, phoneScan, phoneSkin], start: '-200vh', drift: '-160vh', exit: '115vh' },
  { list: [phoneSkin, phoneCalendar, phoneHome, phoneMetrics, phoneScan], start: '-95vh', drift: '-150vh', exit: '-420vh' },
  { list: [phoneHome, phoneMetrics, phoneScan, phoneCalendar, phoneSkin], start: '-230vh', drift: '-175vh', exit: '115vh' },
  { list: [phoneCalendar, phoneScan, phoneSkin, phoneHome, phoneMetrics], start: '-70vh', drift: '-125vh', exit: '-420vh' },
  { list: [phoneScan, phoneSkin, phoneMetrics, phoneCalendar, phoneHome], start: '-215vh', drift: '-170vh', exit: '115vh' },
];

/* words that go from blurred to sharp, one after another */
function Words({ text, show, delay = 0, step = 0.08, gradFrom = -1 }) {
  return text.split(' ').map((w, n) => (
    <motion.span key={n} className={`aw-w ${gradFrom >= 0 && n >= gradFrom ? 'f-grad' : ''}`} initial={{ opacity: 0, filter: 'blur(14px)', y: 16 }}
      animate={show ? { opacity: 1, filter: 'blur(0px)', y: 0 } : { opacity: 0, filter: 'blur(14px)', y: 16 }}
      transition={{ duration: 0.8, ease: E, delay: show ? delay + n * step : 0 }}>{w}{' '}</motion.span>
  ));
}

/* "Get the app" — a moving wall of app screens that clears to make room for the message.
   1 · Three columns of real app screens fill the banner and glide vertically, each column at its own pace.
   2 · The columns slide away (the middle one down, the outer ones up) and the space empties.
   3 · In the empty space the message appears word by word from a blur, then the two store buttons. */
export default function AppShowcase({ on }) {
  const [phase, setPhase] = useState(0);              // 0 before, 1 wall, 2 clearing, 3 message
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!on) { setPhase(0); return undefined; }
    if (reduce) { setPhase(3); return undefined; }
    setPhase(1);
    const a = setTimeout(() => setPhase(2), 3600);
    const b = setTimeout(() => setPhase(3), 4500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [on, reduce]);

  const colAnim = (c, i) => {
    if (phase === 0) return { y: c.start, scale: 1.12 };
    if (phase === 1) return { y: c.drift, scale: 1 };
    return { y: c.exit, scale: 1 };
  };
  const colTrans = (i) => (phase === 1
    ? { duration: 3.6, ease: [0.3, 0, 0.6, 1] }
    : phase >= 2 ? { duration: 1.25, ease: [0.7, 0, 0.84, 0], delay: Math.abs(i - 2) * 0.06 } : { duration: 0 });

  return (
    <div className={`f-sec aw aw--p${phase}`}>
      <div className="aw-bg" aria-hidden="true" />

      <div className="aw-wall" aria-hidden={phase >= 3}>
        {COLS.map((c, i) => (
          <motion.div key={i} className="aw-col" initial={{ y: c.start, scale: 1.12 }} animate={colAnim(c, i)} transition={colTrans(i)}>
            {c.list.map((src, n) => (
              <img key={n} src={src} alt={i === 2 ? 'A screen of the Evera AI app' : ''} draggable="false" />
            ))}
          </motion.div>
        ))}
      </div>

      <div className="aw-copy">
        <p className="aw-kick"><Words text="Your health journey starts here" show={phase === 3} delay={0.1} step={0.05} /></p>
        <h2 className="aw-title"><Words text="Take Charge of Your Health" show={phase === 3} delay={0.3} step={0.09} gradFrom={3} /></h2>
        <p className="aw-line"><Words text="Explore your health insights, connect with your AI assistant, and enjoy personalised guidance wherever you go." show={phase === 3} delay={0.8} step={0.022} /></p>
        <motion.div initial={false} animate={{ opacity: phase === 3 ? 1 : 0, y: phase === 3 ? 0 : 16 }} transition={{ duration: 0.8, ease: E, delay: phase === 3 ? 1.3 : 0 }}>
          <StoreButtons size="md" className="aw-stores" />
        </motion.div>
      </div>
    </div>
  );
}
