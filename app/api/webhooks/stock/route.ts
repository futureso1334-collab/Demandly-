import {NextResponse} from "next/server";
export async function POST(){return NextResponse.json({error:"Stock webhook consumer is not configured. No stock data was changed."},{status:503});}
