import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

const url='http://127.0.0.1:4317/'
process.env.PORT='4317'

async function running(){
  try {
    const response=await fetch(url+'state',{redirect:'error',signal:AbortSignal.timeout(1500)})
    const state=await response.json()
    return response.ok && state.local===true && typeof state.serverNow==='number' && !!state.place
  }catch{return false}
}
function openDisplay(){
  if(process.argv.includes('--check'))return
  const dirs=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean)
  const exe=['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']
    .flatMap(file=>dirs.map(dir=>join(dir,file))).find(file=>existsSync(file))
  const app=spawn(exe||'explorer.exe',exe?['--app='+url]:[url],{detached:true,stdio:'ignore'})
  app.once('error',()=>console.log('Open '+url+' in your browser.'))
  app.unref()
}
if(await running()){
  console.log('Luma is already running.')
  openDisplay()
}else{
  await import('./server.mjs')
  for(let i=0;i<50 && !await running();i++)await delay(150)
  if(!await running())throw Error('Luma could not start. Check that port 4317 is free.')
  console.log('Keep this window open while using Luma. Press Ctrl+C to stop the server.')
  openDisplay()
}
