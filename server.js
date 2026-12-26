const express = require('express');
const path = require('path');
const app = express();
app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(__dirname,'public')));
const API='https://www.googleapis.com/youtube/v3';
const KEY=process.env.YOUTUBE_API_KEY;
const HANDLE='@hkstudio4381';
let cache=null, cacheAt=0;
async function yt(endpoint,params){
  const u=new URL(API+'/'+endpoint);
  for(const [k,v] of Object.entries({...params,key:KEY})) if(v!==undefined&&v!==null)u.searchParams.set(k,v);
  const r=await fetch(u); const data=await r.json();
  if(!r.ok) throw new Error(data.error?.message||'YouTube API request failed');
  return data;
}
async function getChannelData(){
  if(cache&&Date.now()-cacheAt<5*60*1000)return cache;
  if(!KEY)throw new Error('YOUTUBE_API_KEY is not configured on the server.');
  const c=await yt('channels',{part:'snippet,statistics,contentDetails',forHandle:HANDLE});
  const channel=c.items?.[0]; if(!channel)throw new Error('Could not find the official @hkstudio4381 channel.');
  const channelId=channel.id, uploads=channel.contentDetails.relatedPlaylists.uploads;
  let pageToken, ids=[];
  do{
    const p=await yt('playlistItems',{part:'snippet,contentDetails',playlistId:uploads,maxResults:50,pageToken});
    for(const item of p.items||[]){
      if(item.snippet?.channelId===channelId && item.contentDetails?.videoId)ids.push(item.contentDetails.videoId);
    }
    pageToken=p.nextPageToken;
  }while(pageToken);
  let all=[];
  for(let i=0;i<ids.length;i+=50){
    const d=await yt('videos',{part:'snippet,contentDetails,statistics,status',id:ids.slice(i,i+50).join(',')});
    all.push(...(d.items||[]).filter(v=>v.snippet?.channelId===channelId && v.status?.privacyStatus==='public'));
  }
  const videos=all.map(v=>({
    id:v.id,title:v.snippet.title,description:v.snippet.description,
    publishedAt:v.snippet.publishedAt,duration:v.contentDetails.duration,
    views:v.statistics.viewCount||0,
    thumbnail:v.snippet.thumbnails.maxres?.url||v.snippet.thumbnails.high?.url||v.snippet.thumbnails.medium?.url||v.snippet.thumbnails.default?.url
  })).sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt));
  cache={channel:{id:channelId,title:channel.snippet.title,subscribers:channel.statistics.subscriberCount||0},videos};
  cacheAt=Date.now(); return cache;
}
app.get('/api/channel',async(req,res)=>{try{res.json(await getChannelData())}catch(e){res.status(502).json({error:e.message})}});
app.post('/api/ai/chat',async(req,res)=>{
  // Optional AI endpoint: configure an OpenAI-compatible provider on the server.
  const key=process.env.OPENAI_API_KEY, model=process.env.OPENAI_MODEL||'gpt-4o-mini';
  if(!key)return res.status(503).json({error:'AI provider is not configured. Add OPENAI_API_KEY on the server.'});
  try{
    const r=await fetch(process.env.OPENAI_BASE_URL||'https://api.openai.com/v1/chat/completions',{
      method:'POST',headers:{'Authorization':`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({model,messages:[{role:'system',content:'You are HK STUDIO website assistant. Help visitors with the channel and general questions. Never claim access to private channel data.'},{role:'user',content:String(req.body.message||'').slice(0,6000)}]})
    });
    const d=await r.json();if(!r.ok)throw new Error(d.error?.message||'AI request failed');
    res.json({reply:d.choices?.[0]?.message?.content||'No response.'});
  }catch(e){res.status(502).json({error:e.message})}
});
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`HK STUDIO website running on http://localhost:${port}`));
