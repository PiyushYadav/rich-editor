const $=id=>document.getElementById(id);
const HASH="9127529f972a9351ebc9d873c150c6644a9baf588f79ec99515b80f9d36be33a";
let activeField=null;
const originalParents={};

async function checkPassword(){const pwd=$("pwd").value;const message=$("msg");if(!pwd){message.textContent="Please enter the password.";return}try{const buffer=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(pwd));const hash=Array.from(new Uint8Array(buffer)).map(b=>b.toString(16).padStart(2,"0")).join("");if(hash===HASH){localStorage.setItem("rajkaj_auth","yes");$("passwordOverlay").style.display="none";message.textContent=""}else{message.textContent="Incorrect password";$("pwd").select()}}catch(e){message.textContent="Unable to verify password."}}
function updateCount(){const n=$("legacy_text").value.length+$("unicode_text").value.length;$("lblcount1").textContent="Total Characters: "+n}
function flash(s){$("status").textContent=s;setTimeout(()=>$("status").textContent="",1800)}
function editorCount(){const text=$("fullEditor").value;const words=text.trim()?text.trim().split(/\s+/).length:0;$("editorCount").textContent=`Words: ${words} | Characters: ${text.length}`}
function setAppHeight(){const h=window.visualViewport?window.visualViewport.height:window.innerHeight;document.documentElement.style.setProperty("--app-height",`${Math.round(h)}px`)}
function openEditor(id){activeField=id;const source=$(id);$("fullEditor").value=source.value;$("fullEditor").classList.toggle("legacy-font",id==="legacy_text");$("editorTitle").textContent=id==="legacy_text"?"DevLys 010 Editor":"Unicode / Mangal Editor";$("editorConvert").textContent=id==="legacy_text"?"Convert to Unicode":"Convert to DevLys";$("editorOverlay").classList.add("open");$("editorOverlay").setAttribute("aria-hidden","false");document.body.classList.add("editor-open");setAppHeight();editorCount();setTimeout(()=>$("fullEditor").focus(),50)}
function syncEditor(){if(activeField){$(activeField).value=$("fullEditor").value;updateCount()}}
function closeEditor(){syncEditor();$("editorOverlay").classList.remove("open");$("editorOverlay").setAttribute("aria-hidden","true");document.body.classList.remove("editor-open");activeField=null}
function convertFromEditor(){syncEditor();if(activeField==="legacy_text"){convert_to_unicode();activeField="unicode_text";$("fullEditor").value=$("unicode_text").value;$("fullEditor").classList.remove("legacy-font");$("editorTitle").textContent="Unicode / Mangal Result";$("editorConvert").textContent="Convert to DevLys"}else{Convert_to_Kritidev_010();activeField="legacy_text";$("fullEditor").value=$("legacy_text").value;$("fullEditor").classList.add("legacy-font");$("editorTitle").textContent="DevLys 010 Result";$("editorConvert").textContent="Convert to Unicode"}updateCount();editorCount();flash("Converted")}
async function copyValue(value){try{await navigator.clipboard.writeText(value);flash("Copied")}catch{const e=$("fullEditor");e.select();document.execCommand("copy");flash("Copied")}}

async function pasteIntoTextarea(textarea){
 if(!textarea)return;
 try{
  const text=await navigator.clipboard.readText();
  if(!text){flash("Clipboard is empty");return;}
  textarea.setRangeText(text,textarea.selectionStart??textarea.value.length,textarea.selectionEnd??textarea.value.length,"end");
  textarea.dispatchEvent(new Event("input",{bubbles:true}));
  textarea.focus();updateCount();if(textarea.id==="fullEditor")editorCount();flash("Pasted");
 }catch(error){flash("Allow clipboard access, then try Paste again");textarea.focus();}
}
function clearTextarea(textarea){if(!textarea)return;if(confirm("Clear this editor?")){textarea.value="";textarea.dispatchEvent(new Event("input",{bubbles:true}));updateCount();if(textarea.id==="fullEditor")editorCount();flash("Cleared");}}
function makeButton(text,className,handler){const b=document.createElement("button");b.type="button";b.textContent=text;b.className=className;b.addEventListener("click",handler);return b;}
function arrangeMainButtons(textarea,convertButton){
 const row=convertButton?.closest(".row");if(!row)return;
 const copy=row.querySelector(`[data-copy="${textarea.id}"]`);if(!copy)return;
 const paste=makeButton("Paste","quiet",()=>pasteIntoTextarea(textarea));
 const clear=makeButton("Clear","quiet danger",()=>clearTextarea(textarea));
 row.replaceChildren(copy,paste,convertButton,clear);
 row.style.gridTemplateColumns="repeat(4,minmax(0,1fr))";
}
function arrangeEditorButtons(){
 const editor=$("fullEditor"),actions=document.querySelector(".editor-actions");if(!editor||!actions)return;
 const copy=$("editorCopy"),convert=$("editorConvert"),clear=$("editorClear");
 const paste=makeButton("Paste","quiet",()=>pasteIntoTextarea(editor));
 actions.replaceChildren(copy,paste,convert,clear);
 actions.style.gridTemplateColumns="repeat(4,minmax(0,1fr))";
}
function enableTabAsSpaces(textarea){if(!textarea)return;textarea.addEventListener("keydown",function(event){if(event.key!=="Tab")return;event.preventDefault();this.setRangeText("    ",this.selectionStart,this.selectionEnd,"end");this.dispatchEvent(new Event("input",{bubbles:true}));});}
function toggleEditorBold(){
 const editor=$("fullEditor"),button=$("editorBold");
 const isBold=editor.style.fontWeight==="700";
 editor.style.fontWeight=isBold?"400":"700";
 button.classList.toggle("active",!isBold);
 button.setAttribute("aria-pressed",String(!isBold));
 editor.focus();
}
function setEditorAlignment(alignment){
 const allowed=["left","center","right","justify"];
 if(!allowed.includes(alignment))return;
 $("fullEditor").style.textAlign=alignment;
 document.querySelectorAll("[data-align]").forEach(button=>{
  const active=button.dataset.align===alignment;
  button.classList.toggle("active",active);
  button.setAttribute("aria-pressed",String(active));
 });
 $("fullEditor").focus();
}

let richActiveField=null;
function textToRichHtml(text){
 const div=document.createElement("div");
 div.textContent=text||"";
 return div.innerHTML.replace(/\n/g,"<br>");
}
function richPlainText(){return $("richEditor").innerText.replace(/\u00a0/g," ").replace(/\n$/," ").trimEnd()}
function richCount(){const text=richPlainText();const words=text.trim()?text.trim().split(/\s+/).length:0;$("richCount").textContent=`Words: ${words} | Characters: ${text.length}`}
function openRichEditor(id){
 richActiveField=id;const source=$(id),editor=$("richEditor");
 editor.innerHTML=textToRichHtml(source.value);
 editor.classList.toggle("legacy-font",id==="legacy_text");
 $("richTitle").textContent=id==="legacy_text"?"DevLys 010 Rich Editor":"Unicode / Mangal Rich Editor";
 $("richConvert").textContent=id==="legacy_text"?"Convert to Unicode":"Convert to DevLys";
 $("richOverlay").classList.add("open");$("richOverlay").setAttribute("aria-hidden","false");document.body.classList.add("editor-open");
 richCount();setAppHeight();setTimeout(()=>editor.focus(),50);
}
function syncRichText(){if(richActiveField){$(richActiveField).value=richPlainText();$(richActiveField).dispatchEvent(new Event("input",{bubbles:true}));updateCount()}}
function closeRichEditor(){syncRichText();$("richOverlay").classList.remove("open");$("richOverlay").setAttribute("aria-hidden","true");document.body.classList.remove("editor-open");richActiveField=null}
function applyRichCommand(command,value=null){$("richEditor").focus();document.execCommand(command,false,value);richCount()}
function convertStringWithApp(text,direction){
 const legacy=$("legacy_text"),unicode=$("unicode_text"),oldLegacy=legacy.value,oldUnicode=unicode.value;
 let result="";
 if(direction==="toUnicode"){legacy.value=text;convert_to_unicode();result=unicode.value}else{unicode.value=text;Convert_to_Kritidev_010();result=legacy.value}
 legacy.value=oldLegacy;unicode.value=oldUnicode;return result;
}
function convertRichEditor(){
 if(!richActiveField)return;
 const editor=$("richEditor"),toUnicode=richActiveField==="legacy_text";
 const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{if(node.nodeValue)node.nodeValue=convertStringWithApp(node.nodeValue,toUnicode?"toUnicode":"toLegacy")});
 richActiveField=toUnicode?"unicode_text":"legacy_text";
 editor.classList.toggle("legacy-font",!toUnicode);
 $("richTitle").textContent=toUnicode?"Unicode / Mangal Rich Result":"DevLys 010 Rich Result";
 $("richConvert").textContent=toUnicode?"Convert to DevLys":"Convert to Unicode";
 syncRichText();richCount();flash("Rich text converted; formatting preserved");
}
function copyRichText(){copyValue(richPlainText())}
function clearRichEditor(){if(confirm("Clear this rich editor?")){$("richEditor").innerHTML="";richCount();$("richEditor").focus()}}

document.addEventListener("DOMContentLoaded",()=>{
 if(localStorage.getItem("rajkaj_auth")==="yes")$("passwordOverlay").style.display="none";
 $("passwordOpen").addEventListener("click",checkPassword);$("pwd").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();checkPassword()}});
 $("toUnicode").addEventListener("click",()=>{convert_to_unicode();updateCount();flash("Converted to Unicode")});
 $("toLegacy").addEventListener("click",()=>{Convert_to_Kritidev_010();updateCount();flash("Converted to DevLys 010")});
 $("clear").addEventListener("click",()=>{$("legacy_text").value="";$("unicode_text").value="";updateCount();flash("Cleared")});
 $("swap").addEventListener("click",()=>{const a=$("legacy_text").value;$("legacy_text").value=$("unicode_text").value;$("unicode_text").value=a;updateCount()});
 document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>copyValue($(b.dataset.copy).value)));
 document.querySelectorAll("[data-expand]").forEach(b=>b.addEventListener("click",()=>openEditor(b.dataset.expand)));
 document.querySelectorAll("[data-rich]").forEach(b=>b.addEventListener("click",()=>openRichEditor(b.dataset.rich)));
 $("richClose").addEventListener("click",closeRichEditor);$("richDone").addEventListener("click",closeRichEditor);
 $("richBold").addEventListener("mousedown",e=>e.preventDefault());$("richBold").addEventListener("click",()=>applyRichCommand("bold"));
 document.querySelectorAll("[data-rich-align]").forEach(b=>{b.addEventListener("mousedown",e=>e.preventDefault());b.addEventListener("click",()=>applyRichCommand("justify"+b.dataset.richAlign.charAt(0).toUpperCase()+b.dataset.richAlign.slice(1)))});
 $("richConvert").addEventListener("click",convertRichEditor);$("richCopy").addEventListener("click",copyRichText);$("richClear").addEventListener("click",clearRichEditor);$("richEditor").addEventListener("input",richCount);
 $("editorClose").addEventListener("click",closeEditor);$("editorDone").addEventListener("click",closeEditor);$("editorConvert").addEventListener("click",convertFromEditor);$("editorCopy").addEventListener("click",()=>copyValue($("fullEditor").value));
 $("editorClear").addEventListener("click",()=>{if(confirm("Clear this editor?")){$("fullEditor").value="";editorCount()}});$("fullEditor").addEventListener("input",editorCount);
 document.querySelectorAll("[data-size]").forEach(b=>b.addEventListener("click",()=>{$("fullEditor").style.fontSize=b.dataset.size+"px";document.querySelectorAll("[data-size]").forEach(x=>x.classList.toggle("active",x===b))}));
 $("editorBold").addEventListener("click",toggleEditorBold);
 document.querySelectorAll("[data-align]").forEach(b=>b.addEventListener("click",()=>setEditorAlignment(b.dataset.align)));
 enableTabAsSpaces($("legacy_text"));
 enableTabAsSpaces($("unicode_text"));
 enableTabAsSpaces($("fullEditor"));
 arrangeMainButtons($("legacy_text"),$("toUnicode"));
 arrangeMainButtons($("unicode_text"),$("toLegacy"));
 arrangeEditorButtons();
 if(window.visualViewport){visualViewport.addEventListener("resize",setAppHeight);visualViewport.addEventListener("scroll",setAppHeight)}window.addEventListener("resize",setAppHeight);setAppHeight();updateCount();
});
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js"))}
