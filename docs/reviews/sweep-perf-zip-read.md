# Review prompt: `sweep/perf-zip-read`

Review the diff of `sweep/perf-zip-read` against `main` in this repository.
Read `REVIEW.md` first: a wrong "doesn't follow you back" list and an upload
that ends with no message are the failures that matter here. Start with a
count of findings; cite a file and line and a concrete way each one fails.

Goal of the change: an export ZIP that includes photos and videos can be
several gigabytes, and the upload read the whole archive into memory to use a
few small list files. For archives of 32 MB or more,
`next/lib/parse/instagram.ts` now reads the ZIP's directory from the end of
the file and then only the entries `listKind` recognises. Smaller archives
are read exactly as before, and a large archive this reader cannot handle
falls back to the old whole-file read. The lists produced must be identical.

Check each of these yourself:

1. `unzipRelevantFrom` against the ZIP format (APPNOTE): end-of-directory
   search with a trailing comment, ZIP64 locator and end record, ZIP64 extra
   field order, local header lengths, stored and deflated entries, entries
   with data descriptors, encrypted entries, directory entries, file names
   that are not ASCII, multi-disk archives, and offsets above 4 GB.
2. Every way it can return a wrong list without throwing. A thrown error
   falls back to the old path; a silent wrong answer does not.
3. `readZip`: the threshold, the fallback, and that the error path for a ZIP
   with no lists is unchanged for the caller in `next/components/UploadCard.tsx`.
4. The tests: would each fail if the reader regressed? What archive shape is
   untested? Were the two `.zip` fixtures written by a different tool than
   the reader's own test helper?
5. Nothing is sent anywhere: the reader only slices the local file.

Measurement to repeat: build a 300 MB archive with one stored media entry and
the three list fixtures, then time `unzipRelevant(new Uint8Array(await
blob.arrayBuffer()))` against `unzipRelevantFrom(blob)` in Node and compare
peak memory.
