/* A minimal ZIP writer: stored (uncompressed) entries, which every unzip,
   Word and LibreOffice reads. Enough for a .docx and nothing more. */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const enc = new TextEncoder();

export function zip(files) {
  // files: [{ name, data: string|Uint8Array }]
  const items = files.map((f) => {
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    return { name: enc.encode(f.name), data, crc: crc32(data), offset: 0 };
  });

  let size = 0;
  for (const it of items) size += 30 + it.name.length + it.data.length + 46 + it.name.length + 22;
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let p = 0;

  const u16 = (v) => { view.setUint16(p, v, true); p += 2; };
  const u32 = (v) => { view.setUint32(p, v, true); p += 4; };
  const bytes = (b) => { out.set(b, p); p += b.length; };

  for (const it of items) {
    it.offset = p;
    u32(0x04034b50);
    u16(20); u16(0); u16(0);
    u16(0); u16(0);
    u32(it.crc); u32(it.data.length); u32(it.data.length);
    u16(it.name.length); u16(0);
    bytes(it.name);
    bytes(it.data);
  }

  const centralStart = p;
  for (const it of items) {
    u32(0x02014b50);
    u16(20); u16(20); u16(0); u16(0);
    u16(0); u16(0);
    u32(it.crc); u32(it.data.length); u32(it.data.length);
    u16(it.name.length); u16(0); u16(0);
    u16(0); u16(0); u32(0);
    u32(it.offset);
    bytes(it.name);
  }
  const centralSize = p - centralStart;

  u32(0x06054b50);
  u16(0); u16(0);
  u16(items.length); u16(items.length);
  u32(centralSize); u32(centralStart);
  u16(0);

  return out.slice(0, p);
}
