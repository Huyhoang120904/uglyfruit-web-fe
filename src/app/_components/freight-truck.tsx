import { motion, useTransform, type MotionValue } from "motion/react";

function Crate({ label, color }: { label: string; color: string }) {
  return (
    <g>
      {[5, 17, 29, 40].map((cx, i) => (
        <g key={cx} transform={`translate(${cx} ${i % 2 ? 0 : -3})`}>
          <ellipse rx="7" ry="10" fill={i % 2 ? "#efb938" : "#ffdb73"} transform="rotate(28)" />
          <path d="M2-7Q0-15-7-12Q-6-7 2-7" fill="#83aa5a" />
        </g>
      ))}
      <rect x="-1" width="47" height="35" rx="3" fill={color} />
      <path d="M-2 4H47M2 31H43" stroke="#344231" strokeOpacity=".42" strokeWidth="3" />
      {[4, 10, 35, 41].map(n => <path key={n} d={`M${n} 10v15`} stroke="#243b2b" strokeWidth="3" strokeLinecap="round" />)}
      <text x="22" y="24" fontWeight="700" textAnchor="middle" fontSize="18" fill="#203426">{label}</text>
    </g>
  );
}

export function FreightTruck({ travel, loading, opacity, reduced }: {
  travel: MotionValue<number>;
  loading: MotionValue<number>;
  opacity: MotionValue<number>;
  reduced: boolean;
}) {
  const rotate = useTransform(travel, [0, 1], [0, 1710]);
  return (
    <g transform="translate(-82 42)">
      <ellipse cx="82" cy="93" rx="81" ry="5" fill="#0c1913" opacity=".75" />
      <rect x="5" y="64" width="147" height="15" rx="3" fill="#101f1a" />
      <rect x="50" y="70" width="36" height="12" rx="3" fill="#768979" />
      <path d="M55 70v12m25-12v12" stroke="#344337" strokeWidth="3" />
      <path d="M3 61V8H102V61" fill="#344e3d" stroke="#ebead6" strokeWidth="3" />
      <path d="M3 7H103" stroke="#f8f2da" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(6 24)"><Crate label="A" color="#eab64e" /></g>
      <g transform="translate(54 24)">
        <motion.g style={reduced ? undefined : { y: loading, opacity }}>
          <Crate label="B" color="#bad198" />
        </motion.g>
      </g>
      <path d="M0 60H104V68H0Z" fill="#e8e7ce" />
      <path d="M106 74V23Q106 17 112 17H138Q144 17 147 23L160 46V74Z" fill="#ecb74f" />
      <path d="M112 24H137L142 45H112ZM141 24Q144 25 154 45H146Z" fill="#243d37" />
      <path d="M113 25H129L113 41Z" fill="#64877d" />
      <path d="M107 48H160" stroke="#ffda89" strokeWidth="2" />
      <path d="M112 52H120M150 39V31H154" stroke="#283529" strokeWidth="3" strokeLinecap="round" />
      <path d="M154 59H160V65H154Z" fill="#fff6c9" />
      <rect x="151" y="70" width="13" height="7" rx="2" fill="#dedfcd" />
      <rect x="1" y="69" width="6" height="7" rx="1" fill="#ef7750" />
      {[27,132].map(cx => (
        <g key={cx} transform={`translate(${cx} 78)`}>
          <path d="M-17 0a17 17 0 0 1 34 0" fill="#16231a" stroke="#abb298" strokeWidth="3" />
          <motion.g style={reduced ? undefined : { rotate }}>
            <circle r="14" fill="#0d1814" stroke="#394939" strokeWidth="2" />
            <circle r="9" fill="#e4e4ce" />
            <circle r="3.5" fill="#344b40" />
            {[0,90,180,270].map(a => <circle key={a} cx="6" r="1.4" transform={`rotate(${a})`} fill="#536755" />)}
          </motion.g>
        </g>
      ))}
    </g>
  );
}
