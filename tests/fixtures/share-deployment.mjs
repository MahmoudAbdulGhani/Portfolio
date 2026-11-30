// Use the public Vercel route compiler rather than registering the URL patterns
// the test expects. This local adapter covers this app's redirect, filesystem,
// header, query-condition and rewrite rules; it does not simulate an edge CDN.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { getTransformedRoutes } from '@vercel/routing-utils';
import apiEntry from '../../api/index.js';

export function compiledShareHost() {
  const cfg=JSON.parse(readFileSync(new URL('../../vercel.json',import.meta.url),'utf8'));
  const { routes, error }=getTransformedRoutes(cfg);
  if(error) throw new Error(error.message);
  const host=express();
  for(const rule of routes){
    if(rule.handle==='filesystem'){
      host.use(express.static('dist',{index:false,redirect:false}));
      continue;
    }
    const re=new RegExp(rule.src);
    host.use((req,res,next)=>{
      const url=new URL(req.originalUrl,'http://local.test'), match=re.exec(url.pathname);
      if(!match)return next();
      const named={};
      for(const h of rule.has??[]){
        if(h.type!=='query')throw new Error('Unsupported routing condition in test: '+h.type);
        const value=url.searchParams.get(h.key), m=value===null?null:new RegExp('^(?:'+h.value+')$').exec(value);
        if(!m)return next();Object.assign(named,m.groups);
      }
      const expand=value=>value.replace(/\$(\d+|[A-Za-z_]+)\b/g,(_,key)=>match[key]??named[key]??'');
      if(rule.headers?.Location) return res.redirect(rule.status,expand(rule.headers.Location)+url.search);
      for(const [k,v] of Object.entries(rule.headers??{}))res.set(k,expand(v));
      if(rule.continue)return next();
      const target=new URL(expand(rule.dest),'http://local.test');
      if(target.pathname==='/api')return apiEntry(req,res,next); // Preserve the URL observed on production.
      return res.sendFile(resolve('dist','.'+target.pathname));
    });
  }
  return host;
}
