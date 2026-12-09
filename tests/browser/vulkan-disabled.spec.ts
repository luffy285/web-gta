import {chromium,test,expect} from '@playwright/test';

test('game starts in Chromium without Vulkan',async()=>{
 test.setTimeout(180000);
 const executablePath=process.env.PW_CHROMIUM_EXECUTABLE??chromium.executablePath();
 const browser=await chromium.launch({
  executablePath,
  args:['--disable-vulkan'],
 });
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${process.env.PW_PORT??5189}/`);
  await page.getByRole('button',{name:'Explore San Andreas',exact:true}).click({timeout:120000});
  await page.waitForFunction(()=>(window as any).__game?.state()?.player?.grounded===true,undefined,{timeout:90000});
  expect(await page.locator('canvas.world').evaluate(canvas=>(canvas as HTMLCanvasElement).getContext('webgl2')!==null)).toBe(true);
  expect(errors).toEqual([]);
 }finally{
  await browser.close();
 }
});
