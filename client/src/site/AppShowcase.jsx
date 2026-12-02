import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import StoreButtons from '../components/StoreButtons.jsx';
import bg from '../assets/video/evera-bg.jpg';
import phoneHome from '../assets/app/phone-home.webp';
import phoneSkin from '../assets/app/phone-skin.webp';
import phoneMetrics from '../assets/app/phone-metrics.webp';
import phoneScan from '../assets/app/phone-scan.webp';
import phoneCalendar from '../assets/app/phone-calendar.webp';
import './app-showcase.css';

const E = [0.22, 1, 0.36, 1];

/* A full wall of app screens: five columns, five phones each, larger than the screen is wide, so the
   outer columns run off the edges. Positions are a share of the column's own height (20% = one phone).
   Odd columns glide up, even columns glide down, so the wall moves against itself like a living grid.
   The wall is mirrored: column 1 moves exactly like column 5 and column 2 like column 4, so it stays balanced. */
const OUTER = { start: '-8%', drift: '-30%', exit: '-100%' };
const INNER = { start: '-30%', drift: '-14%', exit: '75%' };
const MIDDLE = { start: '-16%', drift: '-34%', exit: '-100%' };
/* Each column shows the same five screens, shifted by two places from its neighbour. Neighbouring columns never
   drift more than 1.5 phones apart, so two identical screens never sit side by side. */
const BASE = [phoneSkin, phoneCalendar, phoneHome, phoneMetrics, phoneScan];
const shift = (n) => BASE.map((_, k) => BASE[(k + n) % 5]);
const COLS = [
  { list: shift(0), ...OUTER },
  { list: shift(2), ...INNER },
  { list: shift(4), ...MIDDLE },
  { list: shift(1), ...INNER },
  { list: shift(3), ...OUTER },
];

/* words that go from blurred to sharp, one after another */
function Words({ text, show, delay = 0, step = 0.08, gradFrom = -1, wrap = '' }) {
  /* wrap: one class for the whole phrase — used for the gradient line so the colour runs across it in one sweep */
  const words = wrap ? [text] : text.split(' ');
  return words.map((w, n) => (
    <motion.span key={n} className={`aw-w ${wrap} ${gradFrom >= 0 && n >= gradFrom ? 'f-grad' : ''}`} initial={{ opacity: 0, filter: 'blur(14px)', y: 16 }}
      animate={show ? { opacity: 1, filter: 'blur(0px)', y: 0 } : { opacity: 0, filter: 'blur(14px)', y: 16 }}
      transition={{ duration: 0.8, ease: E, delay: show ? delay + n * step : 0 }}>{w}{' '}</motion.span>
  ));
}

/* "Get the app" — a moving wall of app screens that clears to make room for the message.
   1 · Once the section has fully slid in, a wall of real app screens settles in and glides, columns against each other.
   2 · The columns slide away in alternate directions and the space empties.
   3 · In the empty space the message appears word by word from a blur, then the two store buttons. */
export default function AppShowcase({ on }) {
  const [phase, setPhase] = useState(0);              // 0 before, 1 wall, 2 clearing, 3 message
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!on) { setPhase(0); return undefined; }
    if (reduce) { setPhase(3); return undefined; }
    /* wait for the slide between sections to finish, so no phone is cut by the moving section edge */
    const w = setTimeout(() => setPhase(1), 700);
    const a = setTimeout(() => setPhase(2), 700 + 3600);
    const b = setTimeout(() => setPhase(3), 700 + 4500);
    return () => { clearTimeout(w); clearTimeout(a); clearTimeout(b); };
  }, [on, reduce]);

  const colAnim = (c) => (phase === 0 ? { y: c.start } : phase === 1 ? { y: c.drift } : { y: c.exit });
  /* one steady glide, then all the columns leave together */
  const colTrans = phase === 1 ? { duration: 3.6, ease: [0.25, 0.1, 0.5, 1] }
    : phase >= 2 ? { duration: 1.2, ease: [0.7, 0, 0.84, 0] } : { duration: 0 };

  return (
    <div className={`f-sec aw aw--p${phase}`}>
      {/* the same background as every other section, so the banner has no visible edge */}
      <div className="f-bgimg" style={{ backgroundImage: `url(${bg})` }} /><div className="f-shade f-shade--deep" />
      <div className="aw-glow" aria-hidden="true" />

      <motion.div className="aw-wall" aria-hidden={phase >= 3} initial={{ scale: 1.12, opacity: 0 }}
        animate={phase === 0 ? { scale: 1.12, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={phase === 0 ? { duration: 0 } : { duration: 1.4, ease: E }}>
        {COLS.map((c, i) => (
          <motion.div key={i} className="aw-col" initial={{ y: c.start }} animate={colAnim(c)} transition={colTrans}>
            {c.list.map((src, n) => (
              <img key={n} src={src} alt={i === 2 ? 'A screen of the Evera AI app' : ''} draggable="false" />
            ))}
          </motion.div>
        ))}
      </motion.div>

      <div className="aw-copy">
        <p className="f-kicker aw-kick"><Words text="Your health journey starts here" show={phase === 3} delay={0.1} step={0.05} /></p>
        <h2 className="f-big f-big--c aw-title"><Words text="Take Charge of" show={phase === 3} delay={0.3} step={0.09} /><br /><Words text="Your Health" show={phase === 3} delay={0.57} step={0} gradFrom={-1} wrap="f-grad" /></h2>
        <p className="aw-line"><Words text="Explore your health insights, connect with your AI assistant, and enjoy personalised guidance wherever you go." show={phase === 3} delay={0.8} step={0.022} /></p>
        <motion.div initial={false} animate={{ opacity: phase === 3 ? 1 : 0, y: phase === 3 ? 0 : 16 }} transition={{ duration: 0.8, ease: E, delay: phase === 3 ? 1.3 : 0 }}>
          <StoreButtons size="md" className="aw-stores" />
        </motion.div>
      </div>
    </div>
  );
}
