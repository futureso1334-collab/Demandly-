import {json} from "@/app/api/_lib";import {addSale,getSales} from "@/lib/mock-store";
export async function GET(){return json({data:getSales(),source:"demo"});}
export async function POST(req:Request){try{const {code,quantity,retailerId}=await req.json();if(!code||!Number.isInteger(quantity))return json({error:"Product code and whole-number quantity are required."},400);const sale=addSale(String(code),quantity,retailerId);return json({ok:true,sale,source:"demo"});}catch(e){return json({error:e instanceof Error?e.message:"Unable to record sale"},400);}}
