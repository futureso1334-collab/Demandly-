import { NextResponse } from "next/server";
export function json(data:unknown,status=200){return NextResponse.json(data,{status})}
export function bodyError(message:string,status=400){return json({error:message},status)}
