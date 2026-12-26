// Screenshot for the report (needs npm start).
import { shoot } from './shot.js';
await shoot([{ file: 'report/figures/tool.png', url: 'http://127.0.0.1:4340/', width: 1300, height: 760, scale: 3, grey: true, prepare: "document.querySelectorAll('[name=kind]')[1].click();new Promise(r=>setTimeout(r,4500))" }]);
