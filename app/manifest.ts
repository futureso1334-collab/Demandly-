import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
 return { name:"Demandly — Demand-driven distribution", short_name:"Demandly", description:"Stock moves where demand lives.", start_url:"/", display:"standalone", background_color:"#FAFAF9", theme_color:"#0F766E", orientation:"portrait", icons:[{src:"/icons/icon-192.png",sizes:"192x192",type:"image/png"},{src:"/icons/icon-512.png",sizes:"512x512",type:"image/png"}] };
}
