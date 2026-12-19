The recorded sounds live here, one file per sound, with manifest.json listing
which file is which. An empty manifest means the section synthesises every
sound, which is how it shipped first.

To fill it: open /phonics/record/ on the phone, record each sound, keep it,
then Export. Unzip the export into the site folder and push. It lands exactly
here.

The keys in manifest.json are the sound ids used by phonics/data.js:
  s a t p i n m d g o c k ck e u r h b f l j v w x y z qu ch sh th ng
  th-voiced ai ee igh oa oo-long oo-short ar or ur ow oi ear air ure er
