import {json,apiContext} from "@/app/api/_lib";
import {z} from "zod";
const schema=z.object({
 role:z.enum(["retailer","brand"]),
 name:z.string().trim().min(2).max(120),
 businessName:z.string().trim().min(2).max(160),
 address:z.string().trim().max(500).default(""),
 city:z.string().trim().max(100).default(""),
 state:z.string().trim().max(100).default(""),
 pincode:z.string().regex(/^\d{6}$/),
 gstin:z.string().trim().max(15).optional(),
 category:z.string().trim().max(100).optional()
});
export async function POST(req:Request){
 const {context,response}=await apiContext(["retailer","brand"]);
 if(response)return response;
 const parsed=schema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return json({error:"Please provide valid business details.",details:parsed.error.flatten()},400);
 const x=parsed.data;
 const {data,error}=await context!.supabase.rpc("register_demandly_business",{
  p_role:x.role,p_name:x.name,p_business_name:x.businessName,p_address:x.address,p_city:x.city,
  p_state:x.state,p_pincode:x.pincode,p_gstin:x.gstin??null,p_category:x.category??null
 });
 if(error)return json({error:error.message==="BUSINESS_PROFILE_ALREADY_EXISTS"?"A business profile already exists for this account.":error.message},400);
 return json({ok:true,id:data,status:"pending"},201);
}
