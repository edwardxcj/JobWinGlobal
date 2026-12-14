import {catalog,query} from '../../feeds/catalog.mjs';
export const config={path:'/jobs/china/:token'};
export default async function list(request,context){
 const token=context.params.token;
 if(request.method!=='GET'||!catalog.has(token))return Response.json({error:'未知招聘站点'},{status:404});
 try{
  const {rows}=await query(token);
  return Response.json({token,rows,asOf:new Date().toISOString()},{headers:{
    'Netlify-CDN-Cache-Control':'public, s-maxage=1800, stale-while-revalidate=3600',
    'Cache-Control':'public, max-age=120','X-Content-Type-Options':'nosniff'
  }});
 }catch{
  return Response.json({error:'暂时无法从招聘官网更新职位'},{status:503,headers:{'Netlify-CDN-Cache-Control':'public, s-maxage=60'}});
 }
}
