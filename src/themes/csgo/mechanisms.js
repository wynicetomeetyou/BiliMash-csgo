const validId=id=>typeof id==='string'&&id.trim().length>0;

/** Round-local durability for real DOM landmarks. The host owns visibility and ammo effects. */
export class KnifeMechanisms {
  #items=new Map();

  constructor({stations=[],arsenalId=null}={}){
    if(!Array.isArray(stations))throw Error('Knife mechanism stations must be an array');
    const add=(id,kind)=>{
      if(!validId(id)||this.#items.has(id))throw Error('Knife mechanism IDs must be nonempty and unique');
      this.#items.set(id,Object.freeze({id,kind,remaining:2,opened:false}));
    };
    for(const station of stations)add(typeof station==='string'?station:station?.id,'seal');
    if(arsenalId!==null)add(arsenalId,'supply');
  }

  get(id){return this.#items.get(id)??null;}
  get snapshot(){return Object.freeze([...this.#items.values()]);}

  strike(id,attackKind){
    if(attackKind!=='light'&&attackKind!=='heavy')return null;
    const current=this.#items.get(id);
    if(!current||current.opened)return null;
    const remaining=Math.max(0,current.remaining-(attackKind==='heavy'?2:1));
    const state=Object.freeze({...current,remaining,opened:remaining===0});
    this.#items.set(id,state);
    return Object.freeze({...state,reward:state.opened&&state.kind==='supply'?'ammo':null});
  }
}
