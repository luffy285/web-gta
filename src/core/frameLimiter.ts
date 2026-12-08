/** The PC original's frame limiter (FrontEndMenuManager.m_bPrefsFrameLimiter, on by default) caps the game at 30 frames a
 * second. The browser keeps the fixed 60 Hz simulation and paces rendering the same way: a display frame is drawn only
 * once a limiter interval has passed, and the menu, which draws nothing new, idles at 10 a second. */
export const FRAME_LIMITER_FPS=30,MENU_FPS=10;
export type FrameCap=30|60|0;
/** `subtitles`: FrontEndMenuManager.m_bShowSubtitles, the PC's and the mobile ports' Subtitles option (on by default):
 * off, the scripts' subtitle lines (text marked ~z~) and the peds' conversation lines are not printed. */
/** FrontEndMenuManager.m_nRadarMode, the PC's and the mobile ports' Radar Mode: MAP & BLIPS, BLIPS ONLY or OFF. */
export type RadarMode='map'|'blips'|'off';
export interface DisplaySettings {frameLimiter:boolean;frameCap:FrameCap;showFps:boolean;subtitles:boolean;radarMode:RadarMode}
export const DEFAULT_DISPLAY:DisplaySettings={frameLimiter:true,frameCap:30,showFps:false,subtitles:true,radarMode:'map'};
export function parseDisplaySettings(value:unknown):DisplaySettings{
 const data=value&&typeof value==='object'?value as Partial<DisplaySettings>:{};
 const frameCap=data.frameCap===30||data.frameCap===60||data.frameCap===0?data.frameCap:typeof data.frameLimiter==='boolean'?(data.frameLimiter?30:0):DEFAULT_DISPLAY.frameCap;
 return {frameLimiter:frameCap===30,frameCap,showFps:typeof data.showFps==='boolean'?data.showFps:DEFAULT_DISPLAY.showFps,subtitles:typeof data.subtitles==='boolean'?data.subtitles:DEFAULT_DISPLAY.subtitles,
  radarMode:data.radarMode==='blips'||data.radarMode==='off'?data.radarMode:DEFAULT_DISPLAY.radarMode};
}
export function readDisplaySettings():DisplaySettings{
 try{return parseDisplaySettings(JSON.parse(localStorage.getItem('grove-display-v1')??'null'));}catch{return {...DEFAULT_DISPLAY};}
}
export function saveDisplaySettings(settings:DisplaySettings){
 try{localStorage.setItem('grove-display-v1',JSON.stringify(settings));}catch{/* The session keeps its settings. */}
}
/** Frame pacing state: `lastDrawn` is the timestamp of the last drawn frame in the limiter's grid. */
export interface FramePacer {lastDrawn:number}
/** Whether a display frame at `now` (ms) is due, and the pacer advanced to it. A display running at a multiple of the
 * cap (60 or 120 Hz against 30) lands on every second or fourth frame; the 1.5 ms slack absorbs timer jitter. */
export function frameDue(pacer:FramePacer,now:number,fps:number|undefined){
 if(fps===undefined){pacer.lastDrawn=now;return true;}
 const interval=1000/fps;
 if(now-pacer.lastDrawn<interval-1.5)return false;
 // Stay on the grid while keeping up; resynchronise after a stall longer than two intervals.
 pacer.lastDrawn=now-pacer.lastDrawn>2*interval?now:pacer.lastDrawn+interval*Math.max(1,Math.floor((now-pacer.lastDrawn+1.5)/interval));
 return true;
}
