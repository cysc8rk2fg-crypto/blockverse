// Deterministic time, sky and weather state for BLOCKVERSE.
export const DAY_LENGTH=1200;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function sampleDayNight(time,dayLength=DAY_LENGTH){
 if(!Number.isFinite(time)||!Number.isFinite(dayLength)||dayLength<=0)throw new TypeError('Invalid world time');
 const phase=((time%dayLength)+dayLength)%dayLength/dayLength*Math.PI*2;
 const daylight=clamp(Math.sin(phase-Math.PI/2)*.5+.5,.08,1);
 return {phase,daylight,sunIntensity:.12+daylight*1.9,sky:[.035+daylight*.5,.055+daylight*.68,.12+daylight*.82],isNight:daylight<.22};
}
export function weatherForDay(day,seed=1337){
 if(!Number.isSafeInteger(day)||!Number.isSafeInteger(seed))throw new TypeError('Invalid weather seed');
 const n=Math.abs(Math.sin(day*127.1+seed*74.7)*43758.5453)%1;
 if(n<.12)return 'rain';
 if(n<.17)return 'storm';
 if(n<.29)return 'cloudy';
 return 'clear';
}
export function advanceWeather(current,dt,elapsed=0){
 if(!['clear','cloudy','rain','storm'].includes(current)||!Number.isFinite(dt)||dt<0||!Number.isFinite(elapsed)||elapsed<0)throw new TypeError('Invalid weather state');
 const duration={clear:150,cloudy:100,rain:90,storm:60}[current];
 return {weather:current,elapsed:elapsed+dt,transitionDue:elapsed+dt>=duration};
}
