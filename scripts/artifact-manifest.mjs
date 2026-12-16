import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
async function inventory(directory) {
  const files = [];
  for (const entry of (await readdir(directory, {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) files.push(...await inventory(path));
    else {const bytes=await readFile(path);files.push({path,bytes:bytes.length,gzipBytes:gzipSync(bytes).length,sha256:sha256(bytes)});}
  }
  return files;
}
const manifest={
  capturedAt:new Date().toISOString(),
  sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  node:process.version,
  source:[...await inventory('src'), ...await Promise.all(['package.json','package-lock.json','scripts/build.mjs','vite.config.ts','index.html'].map(async path=>({path,sha256:sha256(await readFile(path))})))],
  artifacts:await inventory('dist'),
};
await writeFile('evidence/build-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({sourceCommit:manifest.sourceCommit,rawBytes:manifest.artifacts.reduce((n,x)=>n+x.bytes,0),gzipBytes:manifest.artifacts.reduce((n,x)=>n+x.gzipBytes,0)}));
