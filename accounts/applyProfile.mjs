// Shared by the browser, the Netlify proxy and the account Worker.
const applyLimits = {
  resumeId:160, role:100, city:100, mode:6, name:120, email:180,
  phone:60, web:300, availability:120, salary:120, authorization:180, intro:1200
};
export function validApplyProfile(value) {
  return !!value && typeof value==='object' && !Array.isArray(value) &&
    Object.entries(value).every(([key,field])=>
      Object.hasOwn(applyLimits,key) && typeof field==='string' &&
      field.length<=applyLimits[key] &&
      (key!=='mode' || ['','remote','hybrid','onsite'].includes(field)));
}

// Existing hosted Workers only accept a fixed list of keys. Reserve one
// non-question entry until they support applyProfile directly. Keep it
// separate in memory so clearing practice drafts leaves the profile intact.
export const legacyApplyKey = '$jobwin.applyProfile.v1';
export function validApplyWrite({key,value}){
  if(key==='applyProfile')return value===undefined||validApplyProfile(value);
  if(key==='notes'&&Object.hasOwn(value||{},legacyApplyKey))return validApplyProfile(value[legacyApplyKey]);
  return true;
}
function unpackApplyProfile(data) {
  if(!Object.hasOwn(data.notes||{},legacyApplyKey))return;
  const profile=data.notes[legacyApplyKey];
  if(!Object.hasOwn(data,'applyProfile')&&validApplyProfile(profile))data.applyProfile=profile;
  delete data.notes[legacyApplyKey];
  if(!Object.keys(data.notes).length)delete data.notes;
}
