import {NextResponse} from "next/server";
export async function POST(){return NextResponse.json({error:"Sale webhook consumer is not configured. No sale data was changed."},{status:503});}
