import {WORLD_CACHE} from '../assets/staticWorldArchive';

const PLAY_CACHE='web-gta-play-v1';
type WorldFile={path:string;bytes:number;sha256:string;gzip?:boolean;downloadBytes?:number};
type DownloadFile={path:string;bytes:number};
type CacheLike={match(request:RequestInfo|URL):Promise<Response|undefined>;put(request:RequestInfo|URL,response:Response):Promise<void>};
type CacheStorageLike={open(name:string):Promise<CacheLike>};
type StorageLike={
 estimate?():Promise<{usage?:number;quota?:number}>;
 persist?():Promise<boolean>;
};
export interface FullDownloadProgress {completed:number;total:number;completedBytes:number;totalBytes:number}
export interface FullDownloadOptions {
 base:string;
 origin:string;
 caches:CacheStorageLike;
 storage?:StorageLike;
 signal?:AbortSignal;
 fetcher?:typeof fetch;
 onProgress?:(progress:FullDownloadProgress)=>void;
 concurrency?:number;
}

function validPath(path:string){
 return /^play\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.split('/').some(part=>part==='.'||part==='..');
}
function worldPath(base:string,path:string){
 if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.startsWith('/')||path.split('/').some(part=>!part||part==='.'||part==='..'))
  throw new Error('The world manifest contains an unsafe path.');
 return `${base}${path}`;
}
function asFileList(value:unknown):DownloadFile[]{
 if(!value||typeof value!=='object')throw new Error('The offline download list is invalid.');
 const manifest=value as {version?:unknown;files?:unknown};
 if(manifest.version!==1||!Array.isArray(manifest.files)||manifest.files.length>20000)throw new Error('The offline download list is invalid.');
 const paths=new Set<string>();
 const files=manifest.files.map((item):DownloadFile=>{
  if(!item||typeof item!=='object')throw new Error('The offline download list is invalid.');
  const file=item as {path?:unknown;bytes?:unknown};
  if(typeof file.path!=='string'||!validPath(file.path)||paths.has(file.path)||!Number.isSafeInteger(file.bytes)||Number(file.bytes)<=0)
   throw new Error('The offline download list contains an invalid file.');
  paths.add(file.path);
  return {path:file.path,bytes:Number(file.bytes)};
 });
 return files;
}
function sha256Hex(bytes:Uint8Array<ArrayBuffer>){
 return crypto.subtle.digest('SHA-256',bytes).then(hash=>Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''));
}
async function getWorldFiles(files:DownloadFile[],root:URL,fetcher:typeof fetch,signal:AbortSignal){
 const inventory=new Map<string,WorldFile>();
 const worldManifests=files.filter(file=>file.path.startsWith('play/world/')&&file.path.endsWith('/manifest.json'));
 const add=(path:string,spec:WorldFile)=>{
  const existing=inventory.get(path);
  if(existing&&(existing.bytes!==spec.bytes||existing.sha256!==spec.sha256||existing.gzip!==spec.gzip))
   throw new Error(`The world download metadata conflicts for ${path}.`);
  inventory.set(path,spec);
 };
 for(const file of worldManifests){
  const response=await fetcher(new URL(file.path,root),{signal,cache:'no-store'});
  if(!response.ok)throw new Error(`Could not read ${file.path} (${response.status}).`);
  const manifest=await response.json() as {
   archive?:{directory?:{file?:string;bytes?:number;sha256?:string}};
   chunks?:{file?:string;bytes?:number;sha256?:string}[];
   resources?:{bytes?:number;sha256?:string;packed?:{file?:string;bytes?:number}}[];
  };
  const base=file.path.slice(0,file.path.lastIndexOf('/')+1);
  const directory=manifest.archive?.directory;
  if(directory&&typeof directory.file==='string'&&Number.isSafeInteger(directory.bytes)&&typeof directory.sha256==='string')
   add(worldPath(base,directory.file),{path:worldPath(base,directory.file),bytes:Number(directory.bytes),sha256:directory.sha256});
  for(const chunk of manifest.chunks??[]){
   if(typeof chunk.file!=='string'||!Number.isSafeInteger(chunk.bytes)||typeof chunk.sha256!=='string')throw new Error(`Invalid chunk metadata in ${file.path}.`);
   add(worldPath(base,chunk.file),{path:worldPath(base,chunk.file),bytes:Number(chunk.bytes),sha256:chunk.sha256});
  }
  for(const resource of manifest.resources??[]){
   if(!resource.packed)continue;
   if(typeof resource.packed.file!=='string'||!Number.isSafeInteger(resource.packed.bytes)||!Number.isSafeInteger(resource.bytes)||typeof resource.sha256!=='string')
    throw new Error(`Invalid packed-resource metadata in ${file.path}.`);
   const path=worldPath(base,resource.packed.file);
   add(path,{path,bytes:Number(resource.bytes),sha256:resource.sha256,gzip:true,downloadBytes:Number(resource.packed.bytes)});
  }
 }
 const filesByPath=new Map(files.map(file=>[file.path,file]));
 for(const [path,spec] of inventory){
  const file=filesByPath.get(path);
  if(!file)throw new Error(`The offline download list is missing ${path}.`);
  if(file.bytes!==(spec.downloadBytes??spec.bytes))throw new Error(`The published size for ${path} does not match its world manifest.`);
 }
 return inventory;
}
async function worldResponse(response:Response,spec:WorldFile){
 const downloaded=new Uint8Array(await response.arrayBuffer()) as Uint8Array<ArrayBuffer>;
 if(spec.downloadBytes!==undefined&&downloaded.byteLength!==spec.downloadBytes)
  throw new Error(`World file size verification failed for ${spec.path}.`);
 let bytes=downloaded;
 if(spec.gzip){
  try{
   bytes=new Uint8Array(await new Response(new Response(downloaded).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) as Uint8Array<ArrayBuffer>;
  }catch(error){throw new Error(`Could not unpack ${spec.path}.`,{cause:error});}
 }
 if(bytes.length!==spec.bytes||await sha256Hex(bytes)!==spec.sha256)throw new Error(`World file verification failed for ${spec.path}.`);
 return bytes;
}
const mb=(bytes:number)=>`${(bytes/1048576).toFixed(0)} MB`;

/** Downloads every published game file into the caches used by the game itself. Re-running skips completed files. */
export async function downloadFullGame(options:FullDownloadOptions){
 const {base,origin,caches,storage,fetcher=fetch,onProgress}=options;
 const root=new URL(base,origin);if(!root.pathname.endsWith('/'))throw new Error('The game base URL must end with /.');
 const controller=new AbortController(),abort=()=>controller.abort(options.signal?.reason);
 options.signal?.addEventListener('abort',abort,{once:true});if(options.signal?.aborted)abort();
 const persistence=storage?.persist?.().catch(()=>false);
 try{
  const inventoryUrl=new URL('play/offline-manifest.json',root),inventoryResponse=await fetcher(inventoryUrl,{signal:controller.signal,cache:'no-store'});
  if(!inventoryResponse.ok)throw new Error(`Could not load the offline download list (${inventoryResponse.status}).`);
  const files=asFileList(await inventoryResponse.json()),worldFiles=await getWorldFiles(files,root,fetcher,controller.signal);
  const [playCache,worldCache]=await Promise.all([caches.open(PLAY_CACHE),caches.open(WORLD_CACHE)]);
  const jobs=files.map(file=>{
   const world=worldFiles.get(file.path);
   const url=new URL(file.path,root);
   const key=world?new URL(`${base}__world/${world.sha256}`,origin):url;
   return {file,world,url,key,cache:world?worldCache:playCache,storedBytes:world?.bytes??file.bytes};
  });
  let totalBytes=jobs.reduce((sum,job)=>sum+job.storedBytes,0),completed=0,completedBytes=0;
  const missing:{file:DownloadFile;world?:WorldFile;url:URL;key:URL;cache:CacheLike;storedBytes:number}[]=[];
  for(const job of jobs){
   controller.signal.throwIfAborted();
   if(await job.cache.match(job.key)){completed++;completedBytes+=job.storedBytes;}
   else missing.push(job);
  }
  onProgress?.({completed,total:jobs.length,completedBytes,totalBytes});
  const persisted=await persistence;
  const estimate=await storage?.estimate?.();
  const missingBytes=missing.reduce((sum,job)=>sum+job.storedBytes,0);
  if(estimate?.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage<missingBytes)
   throw new Error(`Not enough browser storage: ${mb(missingBytes)} more is needed, but only ${mb(Math.max(0,estimate.quota-estimate.usage))} is available.`);
  const concurrency=Math.max(1,Math.min(8,Math.floor(options.concurrency??4)));
  let next=0;
  const worker=async()=>{
   for(;;){
    controller.signal.throwIfAborted();
    const index=next++;if(index>=missing.length)return;
    const job=missing[index];
    try{
     const response=await fetcher(job.url,{signal:controller.signal,cache:'no-store'});
     if(!response.ok)throw new Error(`HTTP ${response.status}`);
     if(job.world){
      const bytes=await worldResponse(response,job.world);
      await job.cache.put(job.key,new Response(bytes,{headers:{'content-type':'application/octet-stream'}}));
     }else await job.cache.put(job.key,response);
     completed++;completedBytes+=job.storedBytes;
     onProgress?.({completed,total:jobs.length,completedBytes,totalBytes});
    }catch(error){
     controller.abort(error);
     if(error instanceof Error&&error.message.startsWith('World file verification failed'))throw error;
     throw new Error(`Could not download ${job.file.path}: ${error instanceof Error?error.message:String(error)}`,{cause:error});
    }
   }
  };
  await Promise.all(Array.from({length:Math.min(concurrency,missing.length)},worker));
  return {files:jobs.length,bytes:totalBytes,persisted:!!persisted};
 }finally{
  options.signal?.removeEventListener('abort',abort);
 }
}
