import {expect,test,vi} from 'vitest';
import {downloadFullGame} from '../src/core/fullDownload';
import {WORLD_CACHE} from '../src/assets/staticWorldArchive';

const bytes=(text:string)=>new TextEncoder().encode(text) as Uint8Array<ArrayBuffer>;
async function hash(value:Uint8Array){
 const result=await crypto.subtle.digest('SHA-256',value.buffer as ArrayBuffer);
 return Array.from(new Uint8Array(result),byte=>byte.toString(16).padStart(2,'0')).join('');
}
async function gzip(value:Uint8Array){
 return new Uint8Array(await new Response(new Response(value.buffer as ArrayBuffer).body!.pipeThrough(new CompressionStream('gzip'))).arrayBuffer()) as Uint8Array<ArrayBuffer>;
}
function cache(){
 const values=new Map<string,Uint8Array>();
 const key=(request:RequestInfo|URL)=>typeof request==='string'?request:request instanceof URL?request.href:request.url;
 return {values,instance:{
  match:async(request:RequestInfo|URL)=>{const value=values.get(key(request));return value?new Response(value.buffer as ArrayBuffer):undefined;},
  put:async(request:RequestInfo|URL,response:Response)=>{values.set(key(request),new Uint8Array(await response.arrayBuffer()));},
 }};
}

test('downloads and verifies world chunks and packed files into the game caches, then resumes without refetching',async()=>{
 const origin='https://game.test',base='/web-gta/',root=new URL(base,origin);
 const directory=bytes('world directory'),chunk=await gzip(bytes('world chunk')),packed=await gzip(bytes('native text')),audio=bytes('audio bank');
 const directoryHash=await hash(directory),chunkHash=await hash(chunk),packedHash=await hash(bytes('native text'));
 const worldManifest={
  archive:{directory:{file:'directory.bin',bytes:directory.length,sha256:directoryHash}},
  chunks:[{file:'chunks/map.bin',bytes:chunk.length,sha256:chunkHash}],
  resources:[{bytes:bytes('native text').length,sha256:packedHash,packed:{file:'packed/text.bin',bytes:packed.length}}],
 };
 const files=[
  {path:'play/world/manifest.json',bytes:0},
  {path:'play/world/directory.bin',bytes:directory.length},
  {path:'play/world/chunks/map.bin',bytes:chunk.length},
  {path:'play/world/packed/text.bin',bytes:packed.length},
  {path:'play/audio/bank.bin',bytes:audio.length},
 ];
 files[0].bytes=bytes(JSON.stringify(worldManifest)).length;
 const inventory={version:1,files};
 const routes=new Map<string,Uint8Array>([
  ['/web-gta/play/offline-manifest.json',bytes(JSON.stringify(inventory))],
  ['/web-gta/play/world/manifest.json',bytes(JSON.stringify(worldManifest))],
  ['/web-gta/play/world/directory.bin',directory],
  ['/web-gta/play/world/chunks/map.bin',chunk],
  ['/web-gta/play/world/packed/text.bin',packed],
  ['/web-gta/play/audio/bank.bin',audio],
 ]);
 const fetched:string[]=[];
 const fetcher=vi.fn(async(input:RequestInfo|URL)=>{
  const url=input instanceof URL?input:new URL(typeof input==='string'?input:input.url);
  fetched.push(url.pathname);
  const body=routes.get(url.pathname);
  return body?new Response(body.buffer as ArrayBuffer):new Response('missing',{status:404});
 }) as typeof fetch;
 const play=cache(),world=cache(),persist=vi.fn(async()=>true);
 const caches={open:async(name:string)=>name===WORLD_CACHE?world.instance:play.instance};
 const progress:{completed:number;total:number;completedBytes:number;totalBytes:number}[]=[];
 const options={base,origin,caches,storage:{estimate:async()=>({usage:0,quota:1000}),persist},fetcher,onProgress:(value:typeof progress[number])=>progress.push(value)};

 const result=await downloadFullGame(options);
 expect(result.files).toBe(files.length);expect(result.persisted).toBe(true);
 expect(progress.at(-1)?.completed).toBe(files.length);
 expect(play.values.get(`${origin}${base}play/audio/bank.bin`)).toEqual(audio);
 expect(world.values.get(`${origin}${base}__world/${directoryHash}`)).toEqual(directory);
 expect(world.values.get(`${origin}${base}__world/${chunkHash}`)).toEqual(chunk);
 expect(world.values.get(`${origin}${base}__world/${packedHash}`)).toEqual(bytes('native text'));

 const requestedAssets=fetched.filter(path=>path!=='/web-gta/play/offline-manifest.json'&&path!=='/web-gta/play/world/manifest.json');
 await downloadFullGame(options);
 expect(fetched.filter(path=>path!=='/web-gta/play/offline-manifest.json'&&path!=='/web-gta/play/world/manifest.json')).toEqual(requestedAssets);
});

test('stops before fetching files when browser storage is insufficient',async()=>{
 const fetcher=vi.fn(async()=>new Response(JSON.stringify({version:1,files:[{path:'play/audio/bank.bin',bytes:1000}]}))) as typeof fetch;
 const play=cache(),world=cache(),caches={open:async(name:string)=>name===WORLD_CACHE?world.instance:play.instance};
 await expect(downloadFullGame({base:'/',origin:'https://game.test',caches,storage:{estimate:async()=>({usage:900,quota:1000})},fetcher}))
  .rejects.toThrow('Not enough browser storage');
 expect(fetcher).toHaveBeenCalledTimes(1);
});
