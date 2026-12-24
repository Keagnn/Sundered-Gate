export const USERNAME_PROFANITY_ERROR='That username contains inappropriate language. Please choose another.';
// Normalize common separator and leetspeak evasions before checking public names.
const blockedNameFragments=['fuck','fuk','fck','shit','bitch','cunt','whore','slut','nigger','nigga','faggot','retard','kike','chink','spic','dickhead','asshole','motherfucker','pussy','cock','penis','vagina'];
const blockedNameTokens=new Set(['ass','dick','twat','bastard','fag','damn']);
export function inappropriateUsername(name){
  name=typeof name==='string'?name.trim().toLowerCase():'';
  const normalize=value=>value.replace(/[01345789]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g'})[c]);
  const tokens=name.split(/[_-]+/).map(normalize);
  const compact=normalize(name.replace(/[_-]/g,''));
  const forms=[compact,compact.replace(/(.)\1{2,}/g,'$1$1'),compact.replace(/(.)\1+/g,'$1')];
  return tokens.some(t=>blockedNameTokens.has(t))||forms.some(t=>blockedNameTokens.has(t)||blockedNameFragments.some(word=>t.includes(word)||t.includes(word.replace(/(.)\1+/g,'$1'))));
}
