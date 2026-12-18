'use strict';
const Vault=(()=>{
  const encoder=new TextEncoder();
  const version=encoder.encode('HKAUDIT2');
  async function key(header,user,password){
    const input=encoder.encode(JSON.stringify([user.trim(),password]));
    const material=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
    input.fill(0);
    return crypto.subtle.deriveKey({
      name:'PBKDF2',salt:header.subarray(8,24),hash:'SHA-256',iterations:600000
    },material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  const options=header=>({name:'AES-GCM',iv:header.subarray(24,36),additionalData:header,tagLength:128});
  async function seal(bytes,user,password){
    const header=crypto.getRandomValues(new Uint8Array(36));
    header.set(version);
    const result=await crypto.subtle.encrypt(options(header),await key(header,user,password),bytes);
    const out=new Uint8Array(36+result.byteLength);
    out.set(header); out.set(new Uint8Array(result),36);
    return out;
  }
  async function open(blob,user,password){
    const header=blob.subarray(0,36);
    if(blob.length<52||!version.every((v,i)=>header[i]===v))throw Error('Invalid archive');
    const result=await crypto.subtle.decrypt(options(header),await key(header,user,password),blob.subarray(36));
    return new Uint8Array(result);
  }
  return {seal,open};
})();
if(typeof module!=='undefined')module.exports=Vault;
