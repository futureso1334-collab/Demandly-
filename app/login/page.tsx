import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { AuthLogin } from "@/components/login-helper";

export default function Login() {
  return <main className="grid min-h-screen md:grid-cols-2">
    <div className="hidden flex-col justify-between bg-teal-800 p-12 text-white md:flex"><BrandMark light/><div><p className="text-sm font-semibold text-teal-200">THE LOCAL COMMERCE NETWORK</p><h1 className="mt-4 max-w-lg font-display text-5xl font-bold leading-tight">Better shelves. Stronger neighbourhoods.</h1><p className="mt-5 max-w-md leading-7 text-teal-100">A fairer way for retailers and emerging brands to grow together.</p></div><p className="text-xs text-teal-200">Demandly · Stock moves where demand lives.</p></div>
    <div className="flex items-center justify-center p-6"><div className="w-full max-w-md"><BrandMark/><h2 className="mt-12 font-display text-3xl font-bold">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Login with your verified email address and password.</p><div className="card mt-7 p-6"><AuthLogin/></div><p className="mt-6 text-center text-sm text-slate-500"><Link href="/register" className="font-semibold text-teal-700 hover:underline">Create a Demandly account</Link></p></div></div>
  </main>;
}
