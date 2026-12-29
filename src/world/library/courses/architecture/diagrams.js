/**
 * File: src/world/library/courses/architecture/diagrams.js
 * Clean Technical SVG Architectural Plates for Hall 1D — Introduction to Architecture
 */

export const ARCH_DIAGRAMS = {
    designPipeline: `
<svg viewBox="0 0 480 120" class="w-full h-32 rounded-lg bg-slate-950/90 border border-slate-800">
  <g font-family="Inter, system-ui, sans-serif" font-weight="700" text-anchor="middle">
    <rect x="10" y="34" width="58" height="44" rx="6" fill="rgba(56,189,248,0.16)" stroke="#38bdf8"/>
    <text x="39" y="53" fill="#7dd3fc" font-size="8.5">1. SITE</text>
    <text x="39" y="66" fill="#94a3b8" font-size="7">Grade/Sun</text>
    <path d="M68,56 L77,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="78" y="34" width="60" height="44" rx="6" fill="rgba(52,211,153,0.16)" stroke="#34d399"/>
    <text x="108" y="53" fill="#6ee7b7" font-size="8.5">2. PROGRAM</text>
    <text x="108" y="66" fill="#94a3b8" font-size="7">Needs/Zones</text>
    <path d="M138,56 L147,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="148" y="34" width="60" height="44" rx="6" fill="rgba(245,158,11,0.16)" stroke="#f59e0b"/>
    <text x="178" y="53" fill="#fde68a" font-size="8.5">3. BUBBLES</text>
    <text x="178" y="66" fill="#94a3b8" font-size="7">Adjacency</text>
    <path d="M208,56 L217,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="218" y="34" width="60" height="44" rx="6" fill="rgba(192,132,252,0.16)" stroke="#c084fc"/>
    <text x="248" y="53" fill="#e9d5ff" font-size="8.5">4. LOOPS</text>
    <text x="248" y="66" fill="#94a3b8" font-size="7">Circulation</text>
    <path d="M278,56 L287,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="288" y="34" width="58" height="44" rx="6" fill="rgba(244,114,182,0.16)" stroke="#f472b6"/>
    <text x="317" y="53" fill="#fbcfe8" font-size="8.5">5. MASS</text>
    <text x="317" y="66" fill="#94a3b8" font-size="7">Sightlines</text>
    <path d="M346,56 L355,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="356" y="34" width="56" height="44" rx="6" fill="rgba(250,204,21,0.16)" stroke="#facc15"/>
    <text x="384" y="53" fill="#fef08a" font-size="8.5">6. DETAIL</text>
    <text x="384" y="66" fill="#94a3b8" font-size="7">Light/Mat</text>
    <path d="M412,56 L421,56" stroke="#64748b" stroke-width="1.6"/>

    <rect x="422" y="34" width="48" height="44" rx="6" fill="rgba(45,212,191,0.18)" stroke="#2dd4bf"/>
    <text x="446" y="53" fill="#99f6e4" font-size="8.5">7. TEST</text>
    <text x="446" y="66" fill="#94a3b8" font-size="7">1.7m Eye</text>
  </g>
  <path d="M446,78 L446,98 L178,98 L178,79" fill="none" stroke="#475569" stroke-width="1.3" stroke-dasharray="4,3"/>
  <text x="312" y="111" text-anchor="middle" fill="#94a3b8" font-size="8.5">Iterative Feedback Loop — Walk at 1.7 m eye height &amp; refine before finalizing</text>
</svg>`,

    lightGardenPlan: `
<svg viewBox="0 0 460 180" class="w-full h-44 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- Outer boundary lawn/berm -->
  <rect x="18" y="14" width="320" height="152" rx="22" fill="rgba(20,83,45,0.28)" stroke="#34d399" stroke-width="1.6"/>
  <!-- Primary scenic loop walkway -->
  <ellipse cx="178" cy="90" rx="126" ry="56" fill="none" stroke="#cbd5e1" stroke-width="12" stroke-opacity="0.24"/>
  <ellipse cx="178" cy="90" rx="126" ry="56" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6,4"/>
  <!-- Arrival Threshold (West) -->
  <line x1="18" y1="90" x2="56" y2="90" stroke="#f59e0b" stroke-width="6"/>
  <text x="38" y="75" text-anchor="middle" fill="#fde68a" font-size="8.5" font-weight="700">ENTRY</text>
  <!-- Branch Spur East toward Neighbor Attraction -->
  <path d="M298,74 Q345,58 386,58" fill="none" stroke="#c084fc" stroke-width="4" stroke-dasharray="5,3"/>
  <rect x="364" y="38" width="84" height="40" rx="6" fill="rgba(192,132,252,0.16)" stroke="#c084fc"/>
  <text x="406" y="55" text-anchor="middle" fill="#e9d5ff" font-size="8.5" font-weight="700">NEIGHBOR</text>
  <text x="406" y="67" text-anchor="middle" fill="#cbd5e1" font-size="7.5">Attraction Loop</text>
  <!-- Secondary Branch South to Café / Plaza -->
  <path d="M242,140 Q320,145 386,132" fill="none" stroke="#34d399" stroke-width="3.5" stroke-dasharray="5,3"/>
  <rect x="364" y="114" width="84" height="36" rx="6" fill="rgba(52,211,153,0.16)" stroke="#34d399"/>
  <text x="406" y="135" text-anchor="middle" fill="#6ee7b7" font-size="8.5" font-weight="700">PLAZA / CAFÉ</text>
  <!-- Central Light Pavilion ("Weenie" Focal Landmark) & Reflecting Pond -->
  <ellipse cx="178" cy="90" rx="56" ry="26" fill="rgba(14,165,233,0.22)" stroke="#38bdf8" stroke-width="1.5"/>
  <circle cx="178" cy="90" r="14" fill="rgba(250,204,21,0.30)" stroke="#facc15" stroke-width="2"/>
  <circle cx="178" cy="90" r="5" fill="#fef08a"/>
  <!-- Glowing Light Grove Nodes around Loop -->
  <circle cx="110" cy="46" r="5.5" fill="#f472b6"/>
  <circle cx="246" cy="46" r="5.5" fill="#38bdf8"/>
  <circle cx="110" cy="134" r="5.5" fill="#34d399"/>
  <circle cx="246" cy="134" r="5.5" fill="#f59e0b"/>
  <text x="178" y="88" text-anchor="middle" fill="#fef9c3" font-size="7.5" font-weight="700">LIGHT</text>
  <text x="178" y="97" text-anchor="middle" fill="#fef9c3" font-size="7.5" font-weight="700">PAVILION</text>
  <text x="178" y="162" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">Primary Discovery Loop + Visual Magnet Center + Zero Dead-End Branches</text>
</svg>`,

    circulationTopologies: `
<svg viewBox="0 0 460 155" class="w-full h-36 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- 1. Linear -->
  <line x1="26" y1="68" x2="104" y2="68" stroke="#38bdf8" stroke-width="3"/>
  <rect x="34" y="38" width="22" height="20" fill="rgba(56,189,248,0.2)" stroke="#38bdf8"/>
  <rect x="68" y="38" width="22" height="20" fill="rgba(56,189,248,0.2)" stroke="#38bdf8"/>
  <rect x="51" y="78" width="22" height="20" fill="rgba(56,189,248,0.2)" stroke="#38bdf8"/>
  <text x="65" y="132" text-anchor="middle" fill="#7dd3fc" font-size="9" font-weight="700">LINEAR SPINE</text>
  <text x="65" y="144" text-anchor="middle" fill="#94a3b8" font-size="7.5">Galleries / Promenade</text>
  <!-- 2. Hub & Spoke -->
  <circle cx="176" cy="68" r="14" fill="rgba(245,158,11,0.25)" stroke="#f59e0b" stroke-width="2"/>
  <line x1="176" y1="54" x2="176" y2="30" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="188" y1="62" x2="212" y2="48" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="188" y1="74" x2="212" y2="90" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="164" y1="62" x2="140" y2="48" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="164" y1="74" x2="140" y2="90" stroke="#f59e0b" stroke-width="2.2"/>
  <text x="176" y="132" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700">HUB &amp; SPOKE</text>
  <text x="176" y="144" text-anchor="middle" fill="#94a3b8" font-size="7.5">Rotundas / Theme Parks</text>
  <!-- 3. Loop & Branch -->
  <ellipse cx="290" cy="68" rx="34" ry="24" fill="none" stroke="#34d399" stroke-width="2.8"/>
  <line x1="324" y1="68" x2="344" y2="54" stroke="#34d399" stroke-width="2.2" stroke-dasharray="3,2"/>
  <line x1="256" y1="68" x2="238" y2="82" stroke="#34d399" stroke-width="2.2" stroke-dasharray="3,2"/>
  <circle cx="290" cy="68" r="6" fill="#facc15"/>
  <text x="290" y="132" text-anchor="middle" fill="#6ee7b7" font-size="9" font-weight="700">LOOP &amp; BRANCH</text>
  <text x="290" y="144" text-anchor="middle" fill="#94a3b8" font-size="7.5">Malls / Light Gardens</text>
  <!-- 4. Grid Network -->
  <g stroke="#c084fc" stroke-width="2">
    <line x1="374" y1="42" x2="438" y2="42"/><line x1="374" y1="68" x2="438" y2="68"/><line x1="374" y1="94" x2="438" y2="94"/>
    <line x1="386" y1="30" x2="386" y2="106"/><line x1="406" y1="30" x2="406" y2="106"/><line x1="426" y1="30" x2="426" y2="106"/>
  </g>
  <text x="406" y="132" text-anchor="middle" fill="#e9d5ff" font-size="9" font-weight="700">URBAN GRID</text>
  <text x="406" y="144" text-anchor="middle" fill="#94a3b8" font-size="7.5">Cities / Office Bays</text>
</svg>`,

    loadPaths: `
<svg viewBox="0 0 460 165" class="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800">
  <rect x="24" y="54" width="14" height="80" fill="#64748b"/>
  <rect x="108" y="54" width="14" height="80" fill="#64748b"/>
  <rect x="18" y="40" width="110" height="16" fill="#cbd5e1"/>
  <path d="M31,64 L31,126 M115,64 L115,126" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="3,2"/>
  <text x="73" y="150" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-weight="700">Post &amp; Lintel Grid</text>
  <path d="M174,134 L174,80 A54,54 0 0,1 282,80 L282,134 L266,134 L266,80 A38,38 0 0,0 190,80 L190,134 Z" fill="#94a3b8"/>
  <polygon points="222,25 234,25 231,44 225,44" fill="#f59e0b"/>
  <path d="M228,35 Q188,46 182,110 M228,35 Q268,46 274,110" fill="none" stroke="#34d399" stroke-width="2"/>
  <text x="228" y="150" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-weight="700">True Arch + Keystone</text>
  <polygon points="334,100 388,42 442,100" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
  <line x1="388" y1="42" x2="388" y2="100" stroke="#38bdf8" stroke-width="2"/>
  <line x1="361" y1="71" x2="388" y2="100" stroke="#38bdf8" stroke-width="1.8"/>
  <line x1="415" y1="71" x2="388" y2="100" stroke="#38bdf8" stroke-width="1.8"/>
  <rect x="330" y="100" width="12" height="34" fill="#64748b"/>
  <rect x="434" y="100" width="12" height="34" fill="#64748b"/>
  <text x="388" y="150" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-weight="700">Clear-Span Truss</text>
</svg>`,

    compressionRelease: `
<svg viewBox="0 0 440 160" class="w-full h-36 rounded-lg bg-slate-950/90 border border-slate-800">
  <line x1="20" y1="134" x2="420" y2="134" stroke="#475569" stroke-width="2"/>
  <rect x="36" y="92" width="110" height="42" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="2"/>
  <rect x="146" y="30" width="160" height="104" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2"/>
  <rect x="184" y="14" width="84" height="16" fill="rgba(253,224,71,0.18)" stroke="#fde047" stroke-width="1.8"/>
  <rect x="306" y="72" width="96" height="62" fill="rgba(52,211,153,0.10)" stroke="#34d399" stroke-width="1.8"/>
  <circle cx="92" cy="114" r="3.5" fill="#f8fafc"/><line x1="92" y1="118" x2="92" y2="132" stroke="#f8fafc" stroke-width="2"/>
  <circle cx="226" cy="114" r="3.5" fill="#f8fafc"/><line x1="226" y1="118" x2="226" y2="132" stroke="#f8fafc" stroke-width="2"/>
  <path d="M108,120 L208,120" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,3"/>
  <text x="91" y="84" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700">1. COMPRESSION</text>
  <text x="226" y="50" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-weight="700">2. SPATIAL RELEASE</text>
  <text x="354" y="64" text-anchor="middle" fill="#6ee7b7" font-size="9" font-weight="700">3. TERMINATED VISTA</text>
</svg>`,

    lightingLayers: `
<svg viewBox="0 0 440 160" class="w-full h-36 rounded-lg bg-slate-950/90 border border-slate-800">
  <rect x="34" y="24" width="372" height="114" fill="rgba(30,41,59,0.5)" stroke="#94a3b8" stroke-width="2"/>
  <!-- Dropped Cove Ceiling -->
  <path d="M34,42 L116,42 L116,32 M324,32 L324,42 L406,42" fill="none" stroke="#cbd5e1" stroke-width="2.2"/>
  <!-- Layer 1: Ambient Indirect Cove Wash -->
  <path d="M116,34 Q220,16 324,34" fill="none" stroke="#fde047" stroke-width="3" stroke-opacity="0.75"/>
  <text x="220" y="54" text-anchor="middle" fill="#fef08a" font-size="9" font-weight="700">1. AMBIENT (Indirect Cove Wash)</text>
  <!-- Layer 2: Task Pendant over Desk/Island -->
  <line x1="150" y1="42" x2="150" y2="76" stroke="#cbd5e1" stroke-width="1.6"/>
  <polygon points="142,76 158,76 176,112 124,112" fill="rgba(56,189,248,0.18)"/>
  <rect x="118" y="112" width="64" height="26" fill="#475569"/>
  <text x="150" y="104" text-anchor="middle" fill="#7dd3fc" font-size="8.5" font-weight="700">2. TASK</text>
  <!-- Layer 3: Accent Wall Graze on Art / Texture -->
  <polygon points="338,42 350,42 396,118 358,118" fill="rgba(245,158,11,0.22)"/>
  <rect x="386" y="64" width="10" height="44" fill="#f59e0b"/>
  <text x="346" y="104" text-anchor="middle" fill="#fde68a" font-size="8.5" font-weight="700">3. ACCENT</text>
  <text x="220" y="152" text-anchor="middle" fill="#94a3b8" font-size="8.5">Never rely on one flat overhead grid — combine Ambient + Task + Accent</text>
</svg>`,

    fiveStarApartment: `
<svg viewBox="0 0 460 185" class="w-full h-44 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- Left: Generic Box Apartment -->
  <rect x="16" y="22" width="194" height="134" fill="rgba(30,41,59,0.55)" stroke="#64748b" stroke-width="2"/>
  <rect x="16" y="22" width="90" height="58" fill="rgba(244,63,94,0.12)" stroke="#f43f5e" stroke-dasharray="3,2"/>
  <rect x="106" y="22" width="104" height="58" fill="rgba(148,163,184,0.10)" stroke="#64748b"/>
  <rect x="16" y="80" width="194" height="76" fill="rgba(148,163,184,0.08)" stroke="#64748b"/>
  <line x1="94" y1="156" x2="118" y2="156" stroke="#f43f5e" stroke-width="4"/>
  <path d="M106,154 L64,78" stroke="#f43f5e" stroke-width="1.5" stroke-dasharray="4,2"/>
  <text x="61" y="54" text-anchor="middle" fill="#fda4af" font-size="8.5" font-weight="700">BATH / BED</text>
  <text x="158" y="54" text-anchor="middle" fill="#94a3b8" font-size="8.5">KITCHEN</text>
  <text x="113" y="122" text-anchor="middle" fill="#cbd5e1" font-size="8.5">LIVING (No Foyer)</text>
  <text x="113" y="173" text-anchor="middle" fill="#fda4af" font-size="9" font-weight="700">GENERIC: Door opens straight onto Bed/Bath</text>
  <!-- Right: Five-Star Hotel Apartment -->
  <rect x="242" y="22" width="202" height="134" fill="rgba(30,41,59,0.55)" stroke="#34d399" stroke-width="2"/>
  <!-- Entry Foyer + Sightline to Framed Window -->
  <rect x="242" y="112" width="52" height="44" fill="rgba(245,158,11,0.18)" stroke="#f59e0b"/>
  <line x1="256" y1="156" x2="280" y2="156" stroke="#34d399" stroke-width="4"/>
  <!-- Acoustic Closet/Bath Buffer Zone -->
  <rect x="336" y="88" width="40" height="68" fill="rgba(192,132,252,0.20)" stroke="#c084fc"/>
  <!-- Private Bedroom Suite behind buffer -->
  <rect x="376" y="22" width="68" height="134" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
  <!-- Open Living + Dropped-Soffit Kitchen facing Window Vista -->
  <rect x="242" y="22" width="134" height="66" fill="rgba(52,211,153,0.12)" stroke="#34d399"/>
  <line x1="256" y1="22" x2="320" y2="22" stroke="#7dd3fc" stroke-width="4"/>
  <!-- Terminated Vista Sightline -->
  <path d="M268,152 L288,26" stroke="#fde047" stroke-width="1.8" stroke-dasharray="4,2"/>
  <text x="268" y="136" text-anchor="middle" fill="#fde68a" font-size="7.5" font-weight="700">FOYER</text>
  <text x="356" y="120" text-anchor="middle" fill="#e9d5ff" font-size="7" font-weight="700">CLOSET</text>
  <text x="356" y="130" text-anchor="middle" fill="#e9d5ff" font-size="7" font-weight="700">BUFFER</text>
  <text x="410" y="90" text-anchor="middle" fill="#7dd3fc" font-size="8" font-weight="700">QUIET SUITE</text>
  <text x="309" y="56" text-anchor="middle" fill="#6ee7b7" font-size="8" font-weight="700">LIVING + SOFFIT</text>
  <text x="343" y="173" text-anchor="middle" fill="#6ee7b7" font-size="9" font-weight="700">5-STAR: Foyer → Vista + Acoustic Buffer</text>
</svg>`,

    mallAtrium: `
<svg viewBox="0 0 460 165" class="w-full h-40 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- Anchor Dumbbell Plan -->
  <rect x="18" y="42" width="54" height="72" rx="4" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-width="2"/>
  <rect x="224" y="42" width="54" height="72" rx="4" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-width="2"/>
  <rect x="72" y="58" width="152" height="40" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="1.8"/>
  <rect x="82" y="42" width="132" height="16" fill="rgba(148,163,184,0.16)" stroke="#94a3b8"/>
  <rect x="82" y="98" width="132" height="16" fill="rgba(148,163,184,0.16)" stroke="#94a3b8"/>
  <path d="M76,78 L220,78" stroke="#fde047" stroke-width="2" stroke-dasharray="5,3"/>
  <text x="45" y="81" text-anchor="middle" fill="#fde68a" font-size="8" font-weight="700">ANCHOR A</text>
  <text x="251" y="81" text-anchor="middle" fill="#fde68a" font-size="8" font-weight="700">ANCHOR B</text>
  <text x="148" y="53" text-anchor="middle" fill="#cbd5e1" font-size="7">INLINE SHOPS</text>
  <text x="148" y="138" text-anchor="middle" fill="#7dd3fc" font-size="9" font-weight="700">Dumbbell Anchor Pull</text>
  <!-- Vertical Atrium Section -->
  <rect x="304" y="34" width="138" height="90" fill="rgba(30,41,59,0.55)" stroke="#94a3b8" stroke-width="1.8"/>
  <line x1="304" y1="80" x2="344" y2="80" stroke="#cbd5e1" stroke-width="2.5"/>
  <line x1="402" y1="80" x2="442" y2="80" stroke="#cbd5e1" stroke-width="2.5"/>
  <line x1="340" y1="34" x2="406" y2="34" stroke="#38bdf8" stroke-width="4"/>
  <path d="M362,112 L338,68 M384,112 L412,68" stroke="#fde047" stroke-width="1.5" stroke-dasharray="3,2"/>
  <text x="373" y="26" text-anchor="middle" fill="#7dd3fc" font-size="8" font-weight="700">SKYLIGHT</text>
  <text x="373" y="108" text-anchor="middle" fill="#fde68a" font-size="7.5">Upper sightlines</text>
  <text x="373" y="138" text-anchor="middle" fill="#6ee7b7" font-size="9" font-weight="700">Multi-Level Atrium</text>
</svg>`,

    themeParkHub: `
<svg viewBox="0 0 460 175" class="w-full h-44 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- Main Entry Street -> Hub -> Lands -->
  <rect x="144" y="128" width="28" height="36" fill="rgba(245,158,11,0.22)" stroke="#f59e0b"/>
  <circle cx="158" cy="88" r="24" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
  <polygon points="158,69 164,84 152,84" fill="#facc15"/>
  <!-- Spokes to 4 Themed Lands -->
  <line x1="136" y1="82" x2="72" y2="56" stroke="#34d399" stroke-width="2.5"/>
  <line x1="180" y1="82" x2="244" y2="56" stroke="#c084fc" stroke-width="2.5"/>
  <line x1="138" y1="100" x2="78" y2="122" stroke="#f472b6" stroke-width="2.5"/>
  <line x1="178" y1="100" x2="238" y2="122" stroke="#38bdf8" stroke-width="2.5"/>
  <!-- Outer connecting loop between lands -->
  <path d="M72,56 Q158,10 244,56 Q272,92 238,122 M72,56 Q44,92 78,122" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4,3"/>
  <circle cx="72" cy="56" r="14" fill="rgba(52,211,153,0.18)" stroke="#34d399"/>
  <circle cx="244" cy="56" r="14" fill="rgba(192,132,252,0.18)" stroke="#c084fc"/>
  <circle cx="78" cy="122" r="14" fill="rgba(244,114,182,0.18)" stroke="#f472b6"/>
  <circle cx="238" cy="122" r="14" fill="rgba(56,189,248,0.18)" stroke="#38bdf8"/>
  <text x="158" y="97" text-anchor="middle" fill="#fef08a" font-size="7.5" font-weight="700">HUB</text>
  <text x="158" y="150" text-anchor="middle" fill="#fde68a" font-size="7" font-weight="700">MAIN ST</text>
  <!-- Berm & Sightline Screening Diagram on Right -->
  <line x1="296" y1="136" x2="446" y2="136" stroke="#475569" stroke-width="2"/>
  <path d="M350,136 Q372,92 394,136 Z" fill="rgba(52,211,153,0.30)" stroke="#34d399" stroke-width="1.8"/>
  <circle cx="318" cy="120" r="3" fill="#f8fafc"/><line x1="318" y1="123" x2="318" y2="136" stroke="#f8fafc" stroke-width="2"/>
  <rect x="412" y="92" width="24" height="44" fill="rgba(192,132,252,0.22)" stroke="#c084fc"/>
  <line x1="322" y1="120" x2="412" y2="92" stroke="#f43f5e" stroke-width="1.4" stroke-dasharray="3,2"/>
  <text x="372" y="84" text-anchor="middle" fill="#6ee7b7" font-size="8" font-weight="700">BERM + TREES</text>
  <text x="372" y="156" text-anchor="middle" fill="#cbd5e1" font-size="8" font-weight="700">Blocks Visual Leak Between Lands</text>
</svg>`,

    oneillHabitat: `
<svg viewBox="0 0 460 155" class="w-full h-36 rounded-lg bg-slate-950/90 border border-slate-800">
  <!-- Curved cylinder valley floor -->
  <path d="M22,102 Q230,148 438,102" fill="none" stroke="#34d399" stroke-width="3"/>
  <!-- Overhead mirrored valley sky -->
  <path d="M22,38 Q230,8 438,38" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5,3"/>
  <!-- Stepped City Terrace & Canal -->
  <rect x="136" y="106" width="52" height="16" fill="rgba(56,189,248,0.24)" stroke="#38bdf8"/>
  <rect x="188" y="98" width="84" height="24" fill="rgba(245,158,11,0.22)" stroke="#f59e0b"/>
  <rect x="272" y="106" width="52" height="16" fill="rgba(56,189,248,0.24)" stroke="#38bdf8"/>
  <!-- Sightline curving upward -->
  <path d="M230,94 L350,28" stroke="#fde047" stroke-width="1.6" stroke-dasharray="4,2"/>
  <text x="230" y="22" text-anchor="middle" fill="#7dd3fc" font-size="8.5" font-weight="700">OPPOSITE VALLEY LANDSCAPE OVERHEAD (4 KM RADIUS)</text>
  <text x="230" y="146" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="700">Terraced City Anchor • Rooftops &amp; Plazas Are Visible From Above</text>
</svg>`
};
