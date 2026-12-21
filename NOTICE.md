# TOOLBOX software and asset notices

TOOLBOX source is distributed under the GNU Affero General Public License, version 3. This choice accounts for the included IMG.LY background removal library. Keep source available to network users, including your changes. See LICENSE.md. Third-party software, fonts and data remain under their respective licenses.

- IMG.LY background-removal-js v1.7.0 (AGPL-3.0), https://github.com/imgly/background-removal-js. CPU runtime chunks and quantized IS-Net resource: https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/resources.json . Only the required resources are included. See static/licenses/IMG-LY.json. IS-Net: Qin et al., Highly Accurate Dichotomous Image Segmentation, ECCV 2022. Check the underlying model/data rights and intended use before redistribution or commercial deployment.
- Tesseract.js v7, Tesseract.js Core (Apache 2.0) including the LSTM WASM builds and browser worker. Language data from the 4.0.0_best_int directories of @tesseract.js-data/{eng,spa,fra,deu}. Sources: https://github.com/naptha/tesseract.js and https://github.com/tesseract-ocr/tessdata_best .
- ONNX Runtime Web 1.21.0, Microsoft, MIT; Mozilla PDF.js, Apache 2.0; pdf-lib, MIT. Inter variable font by the Inter Project Authors (SIL OFL 1.1), from Fontsource. Lucide icons under ISC with Feather-derived components under MIT.
- See the pinned npm dependency versions and corresponding distributed licenses. Local copies of additional notices are included in static/licenses.
