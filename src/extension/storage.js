/** One document owns these settings. Reloading never restores a previous game. */
export function createPageState(){
  let volume=.3;
  return {
    async load(){return {volume};},
    saveVolume(value){if(Number.isFinite(value)&&value>=0&&value<=.6)volume=value;}
  };
}
