# Readers shipped with the app

Kept here, not on a CDN, so payslips and PDFs can be read with no internet. The service worker
saves these files on the phone the first time they are used (`etp-lib-v1` in `sw.js`; change that
name when a file here changes).

| File | From | Licence |
|---|---|---|
| ocr/tesseract.min.js, ocr/worker.min.js | npm tesseract.js 5.1.1 | Apache-2.0 |
| ocr/tesseract-core-simd-lstm.wasm.js | npm tesseract.js-core 5.1.1 | Apache-2.0 |
| ocr/eng.traineddata.gz | npm @tesseract.js-data/eng (4.0.0_best_int) | Apache-2.0 |
| pdf/pdf.min.js, pdf/pdf.worker.min.js | npm pdfjs-dist 3.11.174 | Apache-2.0 |
