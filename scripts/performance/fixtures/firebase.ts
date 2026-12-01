// Test-only transport. Reads return empty snapshots; all writes fail closed.
import { ponds, expenses, revenues } from './data';
export { FirebaseError } from '@firebase/util';
export const app={name:'performance-test',options:{projectId:'demo-shrimply-performance'}};
export const auth={currentUser:{uid:'owner'}};
export const db={app};
export const storage={app};
export const doc=(...args:unknown[])=>({args});
export const collection=doc;
export const query=doc;
export const where=doc;
export const orderBy=doc;
export const limit=doc;
export const getFunctions=()=>({});
export const httpsCallable = (_functions: unknown, name: string) => async () => {
  if (name === 'getWebPondOverview') return { data: { ponds } };
  if (name === 'getWebFinanceView') {
    const records = [...expenses, ...revenues];
    const totalExpense = expenses.reduce((sum, r) => sum + r.amount, 0);
    const totalIncome = revenues.reduce((sum, r) => sum + r.amount, 0);
    const ids = records.map(r => `${r.type}:${r.id}`);
    return { data: { records, ponds, pageIds: ids, recentIds: ids.slice(0, 5), nextCursor: null,
      summary: { totalExpense, totalIncome, profit: totalIncome - totalExpense, count: records.length,
        expenseCount: expenses.length, incomeCount: revenues.length, months: [] } } };
  }
  throw new Error('Network writes are disabled in this fixture');
};
export const getDocs=async()=>({docs:[],empty:true});
export const getDoc=async()=>({exists:()=>false,data:()=>({})});
export const onSnapshot=(_ref:unknown,...args:any[])=>{const next=args.find(arg=>typeof arg==='function')||args.find(arg=>arg?.next)?.next;let active=true;queueMicrotask(()=>{if(active)next?.({docs:[],size:0,empty:true,metadata:{fromCache:true},exists:()=>false,data:()=>({}),docChanges:()=>[]})});return()=>{active=false}};
export const serverTimestamp=()=>null;
export const Timestamp={fromDate:(date:Date)=>date,now:()=>new Date()};
export const arrayUnion=(...args:unknown[])=>args;
export const arrayRemove=arrayUnion;
export const deleteField=()=>null;
export const writeBatch=()=>{throw new Error('Writes disabled')};
export const addDoc=writeBatch;
export const setDoc=writeBatch;
export const deleteDoc=writeBatch;
export const updateDoc=writeBatch;
export const runTransaction=writeBatch;
export const ref=doc;
export const getDownloadURL=async()=>'';
export const uploadBytes=writeBatch;
export const uploadBytesResumable=writeBatch;
export const deleteObject=writeBatch;
export const signOut=async()=>{};
export const getAuth=()=>auth;
export const onAuthStateChanged=(_auth:unknown,next:Function)=>{next(auth.currentUser);return()=>{}};
