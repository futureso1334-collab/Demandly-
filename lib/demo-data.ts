export type Product={id:string;name:string;brand:string;category:string;mrp:number;margin:number;qty:number;days:number;expiry:string;code:string;image:string};
export const products:Product[]=[
{id:"P001",name:"Ragi Choco Bites",brand:"Millet Munch",category:"Food",mrp:60,margin:18,qty:24,days:4,expiry:"2027-03-18",code:"MM-RCB-001",image:"/images/millet.svg"},
{id:"P002",name:"Jowar Puffs",brand:"Millet Munch",category:"Snacks",mrp:35,margin:20,qty:8,days:11,expiry:"2027-02-12",code:"MM-JP-002",image:"/images/snack.svg"},
{id:"P003",name:"Aloe Vera Gel",brand:"Pure Herbal Care",category:"Beauty",mrp:149,margin:22,qty:12,days:18,expiry:"2027-11-20",code:"PH-AVG-003",image:"/images/beauty.svg"},
{id:"P004",name:"Neem Face Wash",brand:"Pure Herbal Care",category:"Beauty",mrp:99,margin:20,qty:16,days:6,expiry:"2027-09-05",code:"PH-NFW-004",image:"/images/beauty.svg"},
{id:"P005",name:"Masala Peanuts",brand:"Desi Snacks Co.",category:"Snacks",mrp:25,margin:16,qty:32,days:3,expiry:"2027-01-16",code:"DS-MP-005",image:"/images/snack.svg"},
{id:"P006",name:"Banana Chips",brand:"Desi Snacks Co.",category:"Snacks",mrp:40,margin:18,qty:5,days:16,expiry:"2027-01-08",code:"DS-BC-006",image:"/images/snack.svg"},
{id:"P007",name:"Foxtail Millet Mix",brand:"Millet Munch",category:"Food",mrp:120,margin:19,qty:10,days:9,expiry:"2027-05-21",code:"MM-FMM-007",image:"/images/millet.svg"},
{id:"P008",name:"Herbal Hair Oil",brand:"Pure Herbal Care",category:"Beauty",mrp:189,margin:24,qty:7,days:13,expiry:"2027-10-14",code:"PH-HHO-008",image:"/images/beauty.svg"},
{id:"P009",name:"Karam Sev",brand:"Desi Snacks Co.",category:"Snacks",mrp:30,margin:17,qty:18,days:5,expiry:"2027-02-22",code:"DS-KS-009",image:"/images/snack.svg"},
{id:"P010",name:"Millet Breakfast Cup",brand:"Millet Munch",category:"Food",mrp:85,margin:21,qty:3,days:20,expiry:"2027-01-02",code:"MM-MBC-010",image:"/images/millet.svg"}];
export const retailers=["Sri Lakshmi Kirana","Sai General Stores","Vijaya Mart","Raju Kirana & More","Mahalakshmi Stores","Green Basket","Annapurna Traders","City Corner Mart","Srinivas Provision","Balaji Daily Needs","Fresh Choice","Kavya Stores","Ganesh Kirana","Metro Mini Mart","Sree Venkateshwara","Naveen General Store","Haritha Supermarket","Om Sai Stores","Kakatiya Kirana","Mango Tree Mart"];
export const pincodes=["500001","500003","500016","500034","500081"];
export const salesSeries=[{day:"Mon",sales:42},{day:"Tue",sales:58},{day:"Wed",sales:51},{day:"Thu",sales:74},{day:"Fri",sales:68},{day:"Sat",sales:92},{day:"Sun",sales:81}];
export const transactions=[{id:"TXN-1042",label:"Retailer margin · Ragi Choco Bites",amount:10.8,date:"Today, 11:42 AM",status:"Settled"},{id:"TXN-1041",label:"Retailer margin · Masala Peanuts",amount:4,date:"Today, 10:18 AM",status:"Pending"},{id:"TXN-1038",label:"Weekly settlement",amount:840,date:"Yesterday",status:"Settled"},{id:"TXN-1032",label:"Retailer margin · Aloe Vera Gel",amount:32.78,date:"10 Dec",status:"Pending"}];
