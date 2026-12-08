/* Pure pixel correction shared by the rendered photo and its saved output. */
(() => {
 'use strict';
 function adjustPixels(source,gamma=1) {
  if(!Number.isFinite(gamma)||gamma<1||gamma>2.5)throw new RangeError('gamma must be between 1 and 2.5');
  const result=new Uint8ClampedArray(source),lut=new Uint8ClampedArray(256);
  for(let i=0;i<256;i++)lut[i]=Math.round(255*Math.pow(i/255,1/gamma));
  for(let i=0;i<result.length;i+=4){result[i]=lut[result[i]];result[i+1]=lut[result[i+1]];result[i+2]=lut[result[i+2]];}
  return result;
 }
 if(typeof module!=='undefined')module.exports={adjustPixels};
 if(typeof window!=='undefined')window.PhotoBrightness={adjustPixels};
})();
