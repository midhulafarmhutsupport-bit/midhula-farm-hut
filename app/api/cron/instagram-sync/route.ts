import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase/service";
import { syncInstagramReels } from "@/lib/instagram/sync";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET?.trim();
 if(!secret||request.headers.get("authorization")!==`Bearer ${secret}`) return NextResponse.json({error:"Unauthorized"},{status:401});
 const sb=serviceClient(); if(!sb)return NextResponse.json({error:"Supabase service configuration missing"},{status:503});
 const {data:settings,error}=await sb.from("instagram_sync_settings").select("auto_sync_enabled").eq("id",1).single();
 if(error)return NextResponse.json({error:"Instagram sync settings unavailable"},{status:503});
 if(!settings.auto_sync_enabled)return NextResponse.json({skipped:true,reason:"Auto Sync is OFF"});
 try{return NextResponse.json(await syncInstagramReels());}
 catch(e){const message=e instanceof Error?e.message:"Instagram sync failed";await sb.from("instagram_sync_settings").update({last_synced_at:new Date().toISOString(),last_sync_status:"error",last_sync_error:message.slice(0,500)}).eq("id",1);return NextResponse.json({error:message},{status:502});}
}
