/* Arcana UX core: additive, opt-in; does not read diary or alter existing state. */
export const ARCANA_UX_VERSION = "0.1.0";
export const ROUTES = Object.freeze(["home","zodiac","tarot","story","diary","book"]);
export function createNavigation(initial="home"){
  let current=ROUTES.includes(initial)?initial:"home";
  const history=[current];
  return Object.freeze({
    current:()=>current,
    history:()=>[...history],
    go(route){if(!ROUTES.includes(route))return {ok:false,reason:"unknown_route"};if(route!==current){current=route;history.push(route)}return {ok:true,route:current}},
    back(){if(history.length>1)history.pop();current=history.at(-1);return current}
  });
}
export function createAsyncState(){
  let state="idle";
  const allowed={idle:["loading"],loading:["success","error","offline"],success:["loading"],error:["loading"],offline:["loading"]};
  return {get:()=>state,transition(next){if(!allowed[state].includes(next))return false;state=next;return true}};
}
export function auditNavigation(routes=ROUTES){
  return {unique:new Set(routes).size===routes.length,hasHome:routes.includes("home"),hasTarot:routes.includes("tarot"),hasDiary:routes.includes("diary")};
}
