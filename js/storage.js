/* BABA OS local storage layer */
const Store = (() => {
  const KEY = "baba-os-data-v1";
  const empty = {tasks:[],notes:[],reminders:[],memories:[],conversations:[],theme:"light",profileName:"بابایی"};
  function read(){try{return {...empty,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...empty}}}
  let data = read();
  function save(){localStorage.setItem(KEY,JSON.stringify(data))}
  function all(){return data}
  function set(section,value){data[section]=value;save();return data[section]}
  function add(section,item){data[section].unshift(item);save();return item}
  function update(section,id,patch){data[section]=data[section].map(x=>x.id===id?{...x,...patch}:x);save()}
  function remove(section,id){data[section]=data[section].filter(x=>x.id!==id);save()}
  function replace(next){data={...empty,...next};save()}
  return {all,set,add,update,remove,replace,save};
})();