(function(root){
  'use strict';
  // The browser lock serializes cooperating tabs. The exact snapshot comparison
  // also detects earlier writes from tabs that did not take a lock.
  function run(locks,storage,key,expected,action,onConflict,onError){
    function checkAndWrite(){
      try{
        if(storage.getItem(key)!==expected()){onConflict();return false;}
        return action();
      }catch(error){onError(error);return false;}
    }
    if(!locks || typeof locks.request!=='function')return checkAndWrite();
    return locks.request('max-note:write:'+key,{mode:'exclusive'},checkAndWrite)
      .catch(error=>{onError(error);return false;});
  }
  root.MaxNoteStorageGuard={run};
})(typeof window==='undefined'?globalThis:window);
