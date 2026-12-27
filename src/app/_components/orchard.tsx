import { motion, useTransform, type MotionValue } from "motion/react";

function MangoTree({ x, scale }: { x: number; scale: number }) {
  return (
    <g transform={`translate(${x} 140) scale(${scale})`}>
      <path d="M0 0V-55M0-16L-18-42M0-20L18-42" stroke="#ab945f" strokeWidth="6" />
      <path d="M-33-42Q-39-61-22-67C-11-102 23-91 25-63Q43-51 26-32Q9-22-2-34Q-26-22-33-42" fill="#678752" />
      <path d="M-32-46Q-33-68-16-68Q-3-94 13-80Q-4-74-4-55Q-17-59-32-46" fill="#91ab61" />
      {[-19, 0, 18].map((cx,i) => <ellipse key={cx} cx={cx} cy={i===1?-58:-44} rx="5" ry="8" fill="#ffc250" transform={`rotate(24 ${cx} -44)`} />)}
    </g>
  );
}

export function Orchard({ travel, reduced }: { travel: MotionValue<number>; reduced: boolean }) {
  const drift = useTransform(travel, [0, 1], [0, -75]);
  const shift = useTransform(travel, [0, 1], [0, -26]);
  return (
    <g aria-hidden="true">
      <motion.g style={reduced ? undefined : { x: shift }}>
        <circle cx="453" cy="66" r="39" fill="#e9b35d"/>
        <path d="M-15 110Q94 8 229 75T499 68T735 86V162H-15Z" fill="#455d43"/>
      </motion.g>
      <motion.g style={reduced ? undefined : { x: drift }}>
        <path d="M-12 93Q104 49 222 113T464 99T775 98V161H-12Z" fill="#36523e" />
        <path d="M-12 123Q171 83 342 137T762 103V167H-12Z" fill="#557049" />
        {[58,224,254,487,512,724].map(x => <MangoTree key={x} x={x} scale={.56}/>)}
      </motion.g>
      <path d="M-5 141H690V176H-5Z" fill="#324833" />
      <MangoTree x={44} scale={1.18} />
      <MangoTree x={158} scale={.94} />
      <path d="M64 140V96L103 66L143 96V140Z" fill="#ebce91" />
      <path d="M54 101L103 57L152 101H140L103 72L66 101Z" fill="#c17646" />
      <path d="M92 140V106H115V140M71 106H84V122H71M122 106H135V122H122" fill="#263d34" />
      <path d="M276 141V98H405V141Z" fill="#dfc694" />
      <path d="M266 101L288 73H393L415 101Z" fill="#b97346" />
      <path d="M286 141V107H395V141Z" fill="#24392b" />
      {[292,319,346,373].map((x,i) => <rect key={x} x={x} y={i%2?118:126} width={19} height={i%2?22:14} fill="#d9a452" />)}
      <path d="M601 121V30H619V121M630 112V53H645V112" fill="#90a399"/>
      <path d="M508 141V88L548 65V88L588 65V88L628 65V141Z" fill="#d9dfd0"/>
      <path d="M516 98H540V110H516ZM555 98H580V110H555ZM595 98H620V110H595ZM549 141V119H586V141" fill="#34554a"/>
      <path d="M0 151H680" stroke="#92a074" strokeWidth="2"/>
    </g>
  );
}
