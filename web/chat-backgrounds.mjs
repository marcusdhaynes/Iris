// Seamless vector tiles and procedural material textures, no remote assets.
const tile=(body,w=64,h=w)=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>')+'")';
const line=(d,extra='')=>'<path d="'+d+'" fill="none" stroke="#ffffff" stroke-opacity=".24" stroke-width="1" '+extra+'/>';
const dot=(x,y,r=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffffff" fill-opacity=".28"/>';
export const PATTERNS={
 dots:['Dots',tile(dot(8,8),16),16],grid:['Grid',tile(line('M0 0H32V32'),32),32],diagonal:['Diagonal',tile(line('M-16 16L16-16M0 32L32 0M16 48L48 16'),32),32],waves:['Waves',tile(line('M-16 12Q0 -4 16 12T48 12T80 12M-16 36Q0 20 16 36T48 36T80 36'),64,48),64,48],
 honeycomb:['Honeycomb',tile(line('M0 16L16 8 32 16 32 32 16 40 0 32ZM32 16L48 8 64 16 64 32 48 40 32 32M16 0V8M48 0V8M16 40V48M48 40V48'),64,48),64,48],
 diamonds:['Diamonds',tile(line('M32 0L64 32 32 64 0 32ZM32 16L48 32 32 48 16 32Z')),64],
 artDeco:['Art Deco',tile(line('M0 64V32Q0 0 32 0T64 32V64M8 64V32Q8 8 32 8T56 32V64M16 64V32Q16 16 32 16T48 32V64M24 64V32Q24 24 32 24T40 32V64')),64],
 herringbone:['Herringbone',tile(line('M0 0L32 32 64 0M0 16L32 48 64 16M0 32L32 64 64 32M0 48L16 64M48 64L64 48')),64],
 chevron:['Chevron',tile(line('M0 8L16 24 32 8 48 24 64 8M0 24L16 40 32 24 48 40 64 24M0 40L16 56 32 40 48 56 64 40')),64],
 stars:['Constellations',tile(dot(9,11)+dot(27,24)+dot(48,8)+dot(53,45)+dot(18,53)+line('M9 11L27 24 48 8M27 24L53 45 18 53','stroke-dasharray="2 4"')),64],
 crosses:['Crosses',tile(line('M16 8V24M8 16H24M48 40V56M40 48H56')),64],
 rings:['Orbit Rings',tile('<g fill="none" stroke="#fff" stroke-opacity=".24"><circle cx="32" cy="32" r="11"/><circle cx="32" cy="32" r="22"/><circle cx="0" cy="0" r="22"/><circle cx="64" cy="0" r="22"/><circle cx="0" cy="64" r="22"/><circle cx="64" cy="64" r="22"/></g>'),64],
 scales:['Scales',tile(line('M0 0Q16 32 32 0Q48 32 64 0M-16 16Q0 48 16 16Q32 48 48 16Q64 48 80 16M0 32Q16 64 32 32Q48 64 64 32'),64,32),64,32],
 lattice:['Lattice',tile(line('M0 0L64 64M0 64L64 0M-16 16L48 80M16-16L80 48M-16 48L48-16M16 80L80 16')),64],
 isometric:['Isometric',tile(line('M0 0V64M32 0V64M64 0V64M0 0L64 32M0 32L64 64M0 32L64 0M0 64L64 32')),64],
 flowers:['Rosettes',tile('<g fill="none" stroke="#fff" stroke-opacity=".25">'+[0,60,120,180,240,300].map(n=>'<ellipse cx="32" cy="22" rx="8" ry="17" transform="rotate('+n+' 32 32)"/>').join('')+'</g>'),64],
 circuit:['Circuit',tile(line('M0 16H16V32H48V48H64M16 0V8H40V24H64M0 48H8V56H32V64')+dot(16,32,2)+dot(48,48,2)+dot(40,24,2)),64],
 knots:['Celtic Knots',tile(line('M0 32C0 8 32 8 32 32S64 56 64 32M32 0C8 0 8 32 32 32S56 64 32 64','stroke-width="2"')),64],
};
function texture(seed,frequency,octaves,base,opacity,extra=''){return tile('<defs><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="'+frequency+'" numOctaves="'+octaves+'" seed="'+seed+'" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/>'+extra+'</filter></defs><rect width="100%" height="100%" fill="'+base+'"/><rect width="100%" height="100%" filter="url(#n)" opacity="'+opacity+'"/>',512)}
export const TEXTURES={
 paper:['Fine Paper',texture(3,'.66',4,'#c8c0ab','.30'),256],
 linen:['Linen',texture(7,'.07 .78',4,'#a19d92','.55'),256],
 canvas:['Canvas',texture(11,'.32 .8',3,'#9b9181','.6'),256],
 leather:['Leather',texture(19,'.11',5,'#615047','.7','<feComponentTransfer><feFuncR type="gamma" amplitude="1" exponent="1.8"/><feFuncG type="gamma" amplitude="1" exponent="1.8"/><feFuncB type="gamma" amplitude="1" exponent="1.8"/></feComponentTransfer>'),320],
 granite:['Granite',texture(29,'.36',5,'#77787d','.72'),320],
 concrete:['Concrete',texture(37,'.025',6,'#9c9d99','.66'),400],
 marble:['Marble',texture(43,'.012 .035',5,'#d6d1c6','.8','<feComponentTransfer><feFuncR type="gamma" amplitude="1" exponent="3"/><feFuncG type="gamma" amplitude="1" exponent="3"/><feFuncB type="gamma" amplitude="1" exponent="3"/></feComponentTransfer>'),400],
 brushed:['Brushed Metal',texture(53,'.006 .72',3,'#9098a3','.7'),320],
 wood:['Wood Grain',texture(61,'.015 .21',5,'#8c664b','.66'),400],
 slate:['Slate',texture(71,'.055 .13',5,'#3c4650','.6'),320],
 sand:['Sandstone',texture(81,'.32',4,'#bb9a73','.52'),320],
 velvet:['Velvet',texture(91,'.75',3,'#3c304d','.45'),256]
};
export const backgroundOptions=library=>Object.fromEntries(Object.entries(library).map(([k,v])=>[k,v[0]]));
