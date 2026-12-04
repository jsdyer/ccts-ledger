import {readWorkbook} from './workbook.mjs?v=history2';
self.onmessage=async event=>{try{self.postMessage(await readWorkbook(event.data));}catch(e){self.postMessage({error:e.message});}};
