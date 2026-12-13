Object.defineProperty(chainable$1,'name',{value:"chainable"});
const DEV_BUILD=false;
let viewBuildDepth=0;
const warnedSites=new Set();
function buildingView(fn){
if(!DEV_BUILD)return fn();
viewBuildDepth++;
try{
return fn();
}finally{
viewBuildDepth--;
}
}
function isBuildingView(){
return viewBuildDepth>0;
}
function warnUntrackedRead(){
const site=userFrame(new Error());
if(warnedSites.has(site))return;
warnedSites.add(site);
console.warn(
'SwiftUI-For-Web: a State value was read while building a view, outside any reactive scope, '
+'so the view will not update when it changes. Pass the State itself (Text(count), .opacity(isOn)) '
+'or a function for derived values (Text(() => `${count.value} items`)). '
+`Read at: ${site||'unknown'}`
);
}
const FRAMEWORK_ROOT=String(new URL("./src/Core/Dev.js",import.meta.url).href).replace(/Core\/Dev\.js(?:[?#].*)?$/,'');
function userFrame(error){
const lines=String(error?.stack||'').split('\n');
for(const line of lines){
if(!line.includes(FRAMEWORK_ROOT)&&/\d+:\d+\)?\s*$/.test(line))return line.trim().replace(/^at\s+/,'');
}
return'';
}
;
;
const VIEW_DESCRIPTOR=Symbol.for('swiftui.descriptor');
const EMPTY=Object.freeze([]);
function createDescriptor(type,props={},children=EMPTY,key=null,modifiers=EMPTY){
return createOwnedDescriptor(Object.prototype,type,{...props},
children.filter(c=>c!=null),key,[...modifiers]);
}
function createOwnedDescriptor(prototype,type,props,children=EMPTY,key=null,modifiers=EMPTY){
const descriptor={
__proto__:prototype,
$$typeof:VIEW_DESCRIPTOR,
type,
props:Object.freeze(props),
children:children.length?Object.freeze(children):EMPTY,
key,
modifiers:modifiers.length?Object.freeze(modifiers):EMPTY,
};
if(DEV_BUILD){
const limit=Error.stackTraceLimit;
Error.stackTraceLimit=16;
Object.defineProperty(descriptor,'_source',{value:new Error(),enumerable:false});
Error.stackTraceLimit=limit;
}
return Object.freeze(descriptor);
}
function isDescriptor(value){
return value!=null&&
typeof value==='object'&&
value.$$typeof===VIEW_DESCRIPTOR;
}
function isLegacyView(value){
return value!=null&&
typeof value==='object'&&
typeof value._render==='function'&&
!isDescriptor(value);
}
;
;
function addModifier(descriptor,modifier){
if(!isDescriptor(descriptor)){
throw new Error('addModifier requires a view descriptor');
}
return createDescriptor(
descriptor.type,
descriptor.props,
descriptor.children,
descriptor.key,
[...descriptor.modifiers,modifier]
);
}
function setKey(descriptor,key){
if(!isDescriptor(descriptor)){
throw new Error('setKey requires a view descriptor');
}
return createDescriptor(
descriptor.type,
descriptor.props,
descriptor.children,
key,
descriptor.modifiers
);
}
const ModifierType={
PADDING:'padding',
FRAME:'frame',
FOREGROUND_COLOR:'foregroundColor',
BACKGROUND:'background',
FONT:'font',
OPACITY:'opacity',
CORNER_RADIUS:'cornerRadius',
BORDER:'border',
SHADOW:'shadow',
ON_TAP:'onTap',
ON_APPEAR:'onAppear',
ON_DISAPPEAR:'onDisappear',
ON_CHANGE:'onChange',
TASK:'task',
SEARCHABLE:'searchable',
SHEET:'sheet',
PRESENTATION:'presentation',
ACCESSIBILITY_LABEL:'accessibilityLabel',
ACCESSIBILITY_VALUE:'accessibilityValue',
ACCESSIBILITY_HINT:'accessibilityHint',
ACCESSIBILITY_IDENTIFIER:'accessibilityIdentifier',
CLIP_SHAPE:'clipShape',
COLOR_EFFECT:'colorEffect',
DISTORTION_EFFECT:'distortionEffect',
LAYER_EFFECT:'layerEffect',
TAG:'tag',
NAVIGATION_TITLE:'navigationTitle',
ENVIRONMENT:'environment',
ANIMATION:'animation',
TRANSITION:'transition',
MATCHED_GEOMETRY:'matchedGeometryEffect',
GESTURE:'gesture',
MASK:'mask',
CONTENT_SHAPE:'contentShape',
CUSTOM:'custom'
};
function createModifier(type,value){
let frozenValue=value;
if(typeof value==='object'&&value!==null){
const hasPrototypeMethods=Object.getPrototypeOf(value)!==Object.prototype&&
Object.getPrototypeOf(value)!==null;
if(!hasPrototypeMethods&&!Array.isArray(value)){
frozenValue=Object.freeze({...value});
}
}
return Object.freeze({
type,
value:frozenValue
});
}
const ViewDescriptor_default={
createDescriptor,
isDescriptor,
isLegacyView,
addModifier,
setKey,
createModifier,
ModifierType,
VIEW_DESCRIPTOR
};
;
let counters=new Map();
function nextElementId(prefix){
const next=(counters.get(prefix)??0)+1;
counters.set(prefix,next);
return`${prefix}-${next}`;
}
;
;
const SyncLane=0;
const DiscreteLane=1;
const DefaultLane=2;
const TransitionLane=3;
const IdleLane=4;
const LANE_NAMES=['sync','discrete','default','transition','idle'];
const _pendingWork=new Map([
[SyncLane,new Set()],
[DiscreteLane,new Set()],
[DefaultLane,new Set()],
[TransitionLane,new Set()],
[IdleLane,new Set()],
]);
let _microtaskScheduled=false;
let _rafScheduled=false;
let _idleScheduled=false;
let _isFlushing=false;
let _batchDepth=0;
let _postFlushCallbacks=new Set();
const FRAME_BUDGET_MS=8;
const IDLE_FALLBACK_BUDGET_MS=50;
const _callbackLanes=new Map();
let _stats={
batchedUpdates:0,
totalFlushes:0,
skippedDuplicates:0,
maxBatchSize:0,
};
function scheduleWork(callback,lane=DefaultLane){
const existingLane=_callbackLanes.get(callback);
if(existingLane!==undefined){
if(existingLane<=lane){
_stats.skippedDuplicates++;
return;
}
_pendingWork.get(existingLane).delete(callback);
}
_pendingWork.get(lane).add(callback);
_callbackLanes.set(callback,lane);
if(lane===SyncLane){
if(_batchDepth===0&&!_isFlushing){
flushSync();
}
}else if(lane<=DefaultLane){
scheduleMicrotaskFlush();
}else if(lane===TransitionLane){
scheduleRAFFlush();
}else{
scheduleIdleFlush();
}
}
function schedulePostFlush(callback){
_postFlushCallbacks.add(callback);
}
function batchUpdates(){
_batchDepth++;
}
function endBatch(){
_batchDepth--;
if(_batchDepth===0&&!_isFlushing){
flushSync();
}
}
function batch(fn){
batchUpdates();
try{
return fn();
}finally{
endBatch();
}
}
function runCallback(callback,source){
try{
callback();
}catch(error){
console.error(
`[SwiftUI-For-Web] A scheduled update (${source}) threw; other updates continue.`,
error
);
}
}
function requeue(callbacks,from,lane){
const work=_pendingWork.get(lane);
const scheduledDuringRun=Array.from(work);
work.clear();
for(let i=from;i<callbacks.length;i++){
const callback=callbacks[i];
const existingLane=_callbackLanes.get(callback);
if(existingLane!==undefined&&existingLane<lane)continue;
if(existingLane!==undefined&&existingLane>lane){
_pendingWork.get(existingLane).delete(callback);
}
work.add(callback);
_callbackLanes.set(callback,lane);
}
for(const callback of scheduledDuringRun){
work.add(callback);
}
}
function flushSync(){
if(_isFlushing)return;
_isFlushing=true;
const MAX_ITERATIONS=100;
let iteration=0;
try{
for(;;){
let didWork=false;
for(let lane=SyncLane;lane<=DefaultLane;lane++){
const work=_pendingWork.get(lane);
if(work.size===0)continue;
didWork=true;
_stats.totalFlushes++;
_stats.maxBatchSize=Math.max(_stats.maxBatchSize,work.size);
_stats.batchedUpdates+=work.size;
const callbacks=Array.from(work);
work.clear();
for(const cb of callbacks){
_callbackLanes.delete(cb);
}
for(const callback of callbacks){
runCallback(callback,LANE_NAMES[lane]);
}
}
if(!didWork)break;
if(++iteration>=MAX_ITERATIONS){
console.error(
'[Scheduler] flushSync hit '+MAX_ITERATIONS+
' iterations — likely a runaway effect that re-schedules itself.'
);
break;
}
}
if(_postFlushCallbacks.size>0){
const postCallbacks=Array.from(_postFlushCallbacks);
_postFlushCallbacks.clear();
for(const cb of postCallbacks){
runCallback(cb,'post-flush');
}
}
}finally{
_isFlushing=false;
}
}
function scheduleMicrotaskFlush(){
if(_microtaskScheduled)return;
_microtaskScheduled=true;
queueMicrotask(()=>{
_microtaskScheduled=false;
if(_batchDepth===0){
flushSync();
}
});
}
function scheduleRAFFlush(){
if(_rafScheduled)return;
_rafScheduled=true;
requestAnimationFrame(()=>{
_rafScheduled=false;
flushTransitionWork();
});
}
function scheduleIdleFlush(){
if(_idleScheduled)return;
_idleScheduled=true;
const scheduleIdle=typeof requestIdleCallback==='function'
?requestIdleCallback
:(cb)=>setTimeout(cb,1);
scheduleIdle((deadline)=>{
_idleScheduled=false;
flushIdleWork(deadline);
});
}
function flushTransitionWork(){
const work=_pendingWork.get(TransitionLane);
if(work.size===0)return;
const start=performance.now();
const callbacks=Array.from(work);
work.clear();
for(const cb of callbacks){
_callbackLanes.delete(cb);
}
for(let i=0;i<callbacks.length;i++){
runCallback(callbacks[i],LANE_NAMES[TransitionLane]);
if(performance.now()-start>FRAME_BUDGET_MS&&i<callbacks.length-1){
requeue(callbacks,i+1,TransitionLane);
break;
}
}
if(work.size>0)scheduleRAFFlush();
}
function flushIdleWork(deadline){
const work=_pendingWork.get(IdleLane);
if(work.size===0)return;
const callbacks=Array.from(work);
work.clear();
for(const cb of callbacks){
_callbackLanes.delete(cb);
}
const hasDeadline=deadline&&typeof deadline.timeRemaining==='function';
const start=performance.now();
for(let i=0;i<callbacks.length;i++){
runCallback(callbacks[i],LANE_NAMES[IdleLane]);
const outOfTime=hasDeadline
?deadline.timeRemaining()<=0
:performance.now()-start>IDLE_FALLBACK_BUDGET_MS;
if(outOfTime&&i<callbacks.length-1){
requeue(callbacks,i+1,IdleLane);
break;
}
}
if(work.size>0)scheduleIdleFlush();
}
const _domWriteQueue=[];
let _domWriteScheduled=false;
function enqueueDOMWrite(writeFn){
_domWriteQueue.push(writeFn);
if(!_domWriteScheduled){
_domWriteScheduled=true;
requestAnimationFrame(flushDOMWrites);
}
}
function flushDOMWrites(){
_domWriteScheduled=false;
const writes=_domWriteQueue.splice(0);
for(const write of writes){
runCallback(write,'DOM write');
}
}
function getSchedulerStats(){
return{..._stats};
}
function resetSchedulerStats(){
_stats={
batchedUpdates:0,
totalFlushes:0,
skippedDuplicates:0,
maxBatchSize:0,
};
}
function isFlushing(){
return _isFlushing;
}
const Scheduler_default={
scheduleWork,
schedulePostFlush,
batchUpdates,
endBatch,
batch,
flushSync,
enqueueDOMWrite,
getSchedulerStats,
resetSchedulerStats,
isFlushing,
SyncLane,
DiscreteLane,
DefaultLane,
TransitionLane,
IdleLane,
};
;
;
const _handlers=new WeakMap();
const _activeRoots=new Map();
const CAPTURE_EVENTS=new Set([
'focus','blur','scroll','load','error',
]);
const NON_BUBBLING=new Set([
'focus','blur','load','error','scroll',
]);
function delegateEvent(element,eventType,handler,root){
if(!element||!eventType||!handler)return;
let elementHandlers=_handlers.get(element);
if(!elementHandlers){
elementHandlers=new Map();
_handlers.set(element,elementHandlers);
}
const existing=elementHandlers.get(eventType);
elementHandlers.set(eventType,existing
?function composed(event){existing.call(this,event);handler.call(this,event);}
:handler);
if(root){
ensureRootListener(root,eventType);
}
}
function undelegateEvent(element,eventType){
const elementHandlers=_handlers.get(element);
if(elementHandlers){
elementHandlers.delete(eventType);
if(elementHandlers.size===0){
_handlers.delete(element);
}
}
}
function undelegateAll(element){
_handlers.delete(element);
}
function initDelegation(root,eventTypes){
if(!root)return;
const types=eventTypes||[
'click','dblclick','mousedown','mouseup','mouseover','mouseout',
'input','change','keydown','keyup','keypress',
'focus','blur',
'touchstart','touchend','touchmove',
'pointerdown','pointerup','pointermove',
];
for(const type of types){
ensureRootListener(root,type);
}
}
function teardownDelegation(root){
const types=_activeRoots.get(root);
if(!types)return;
for(const type of types){
const useCapture=CAPTURE_EVENTS.has(type);
root.removeEventListener(type,rootHandler,useCapture);
}
_activeRoots.delete(root);
}
function ensureRootListener(root,eventType){
let types=_activeRoots.get(root);
if(!types){
types=new Set();
_activeRoots.set(root,types);
}
if(types.has(eventType))return;
types.add(eventType);
const useCapture=CAPTURE_EVENTS.has(eventType);
root.addEventListener(eventType,rootHandler,useCapture);
}
function rootHandler(event){
const type=event.type;
let target=event.target;
batchUpdates();
try{
while(target&&target!==event.currentTarget){
const elementHandlers=_handlers.get(target);
if(elementHandlers){
const handler=elementHandlers.get(type);
if(handler){
handler(event);
if(event.cancelBubble)break;
}
}
target=target.parentElement;
}
}finally{
endBatch();
}
}
const EventDelegate_default={
delegateEvent,
undelegateEvent,
undelegateAll,
initDelegation,
teardownDelegation,
};
;
const SMALL_REGISTRY=16;
const _appearCallbacks=new Map();
const _disappearCallbacks=new Map();
const _releasedDisappearCallbacks=[];
let _observer=null;
let _pendingAppearCheck=false;
const _newAppearElements=new Set();
const _addedRoots=[];
const _removedRoots=[];
function onAppear(element,callback){
if(!element||!callback)return;
if(document.contains(element)){
queueMicrotask(()=>callback());
return;
}
addCallback(_appearCallbacks,element,callback);
_newAppearElements.add(element);
ensureObserver();
scheduleAppearCheck();
}
function onDisappear(element,callback){
if(!element||!callback)return;
addCallback(_disappearCallbacks,element,callback);
ensureObserver();
}
function removeCallbacks(element){
_appearCallbacks.delete(element);
_newAppearElements.delete(element);
_disappearCallbacks.delete(element);
maybeDisconnectObserver();
}
function releaseCallbacks(element){
if(!_appearCallbacks.size&&!_disappearCallbacks.size)return;
_appearCallbacks.delete(element);
_newAppearElements.delete(element);
const disappear=_disappearCallbacks.get(element);
if(disappear){
_disappearCallbacks.delete(element);
_releasedDisappearCallbacks.push(...disappear);
scheduleAppearCheck();
}
maybeDisconnectObserver();
}
function cancelAppear(element,callback){
if(callback){
const callbacks=_appearCallbacks.get(element);
const index=callbacks?callbacks.indexOf(callback):-1;
if(index===-1)return;
callbacks.splice(index,1);
if(callbacks.length>0)return;
}
if(_appearCallbacks.delete(element)){
_newAppearElements.delete(element);
maybeDisconnectObserver();
}
}
;
function flushLifecycleCallbacks(){
_newAppearElements.clear();
_addedRoots.length=0;
_removedRoots.length=0;
runReleasedDisappearCallbacks();
for(const element of[..._appearCallbacks.keys()]){
if(document.contains(element))fireAppear(element);
}
for(const element of[..._disappearCallbacks.keys()]){
if(!document.contains(element))fireDisappear(element);
}
maybeDisconnectObserver();
}
function addCallback(registry,element,callback){
const callbacks=registry.get(element);
if(callbacks)callbacks.push(callback);
else registry.set(element,[callback]);
}
function runReleasedDisappearCallbacks(){
if(_releasedDisappearCallbacks.length===0)return;
const released=_releasedDisappearCallbacks.splice(0);
for(const callback of released){
try{
callback();
}catch(e){
console.error('onDisappear callback error:',e);
}
}
}
function fireAppear(element){
const callbacks=_appearCallbacks.get(element);
if(!callbacks)return;
_appearCallbacks.delete(element);
for(const callback of callbacks){
try{
callback();
}catch(e){
console.error('onAppear callback error:',e);
}
}
}
function fireDisappear(element){
const callbacks=_disappearCallbacks.get(element);
if(!callbacks)return;
_disappearCallbacks.delete(element);
for(const callback of callbacks){
try{
callback();
}catch(e){
console.error('onDisappear callback error:',e);
}
}
}
function registeredInSubtrees(roots,registry,connected){
const found=[];
const seen=new Set();
for(const root of roots){
if(!root||root.nodeType!==1||seen.has(root))continue;
if(document.contains(root)!==connected)continue;
const stack=[root];
while(stack.length>0){
const node=stack.pop();
if(seen.has(node))continue;
seen.add(node);
if(registry.has(node))found.push(node);
const children=node.children;
if(children){
for(let i=children.length-1;i>=0;i--)stack.push(children[i]);
}
}
}
return found;
}
function processPendingChanges(){
const added=_addedRoots.splice(0);
const removed=_removedRoots.splice(0);
const fresh=[..._newAppearElements];
_newAppearElements.clear();
runReleasedDisappearCallbacks();
for(const element of fresh){
if(_appearCallbacks.has(element)&&document.contains(element))fireAppear(element);
}
if(added.length>0&&_appearCallbacks.size>0){
if(_appearCallbacks.size<=SMALL_REGISTRY){
for(const element of[..._appearCallbacks.keys()]){
if(document.contains(element))fireAppear(element);
}
}else{
for(const element of registeredInSubtrees(added,_appearCallbacks,true)){
fireAppear(element);
}
}
}
if(removed.length>0&&_disappearCallbacks.size>0){
if(_disappearCallbacks.size<=SMALL_REGISTRY){
for(const element of[..._disappearCallbacks.keys()]){
if(!document.contains(element))fireDisappear(element);
}
}else{
for(const element of registeredInSubtrees(removed,_disappearCallbacks,false)){
fireDisappear(element);
}
}
}
maybeDisconnectObserver();
}
function ensureObserver(){
if(_observer)return;
_observer=new MutationObserver((records)=>{
for(const record of records||[]){
const{addedNodes,removedNodes}=record;
if(addedNodes)for(let i=0;i<addedNodes.length;i++)_addedRoots.push(addedNodes[i]);
if(removedNodes)for(let i=0;i<removedNodes.length;i++)_removedRoots.push(removedNodes[i]);
}
scheduleAppearCheck();
});
_observer.observe(document.body,{
childList:true,
subtree:true,
});
}
function scheduleAppearCheck(){
if(_pendingAppearCheck)return;
_pendingAppearCheck=true;
queueMicrotask(()=>{
_pendingAppearCheck=false;
processPendingChanges();
});
}
function maybeDisconnectObserver(){
if(_appearCallbacks.size===0&&_disappearCallbacks.size===0){
if(_observer){
_observer.disconnect();
_observer=null;
}
_addedRoots.length=0;
_removedRoots.length=0;
}
}
function getLifecycleStats(){
return{
pendingAppear:_appearCallbacks.size,
pendingDisappear:_disappearCallbacks.size,
observerActive:_observer!==null,
};
}
const LifecycleObserver_default={
onAppear,
onDisappear,
removeCallbacks,
releaseCallbacks,
cancelAppear,
flushLifecycleCallbacks,
getLifecycleStats,
};
;
;
;
const _pools=new Map();
const _poolable=new WeakSet();
const _releaseHooks=new WeakMap();
function onRelease(element,dispose){
if(!element||typeof dispose!=='function')return;
const hooks=_releaseHooks.get(element);
if(hooks)hooks.push(dispose);
else _releaseHooks.set(element,[dispose]);
}
function runReleaseHooks(element){
const hooks=_releaseHooks.get(element);
if(!hooks)return;
_releaseHooks.delete(element);
for(const dispose of hooks)dispose();
}
const MAX_POOL_SIZE=50;
const POOLABLE_TAGS=new Set([
'div','span','button','input','img','a','label','hr','p'
]);
let _hits=0;
let _misses=0;
let _suspended=0;
function withoutPooling(fn){
_suspended++;
try{
return fn();
}finally{
_suspended--;
}
}
function acquireElement(tagName){
if(_suspended)return document.createElement(tagName);
const tag=tagName.toLowerCase();
const pool=_pools.get(tag);
if(pool&&pool.length>0){
_hits++;
const element=pool.pop();
return element;
}
_misses++;
const element=document.createElement(tagName);
_poolable.add(element);
return element;
}
function releaseElement(element){
if(!element||!element.tagName)return;
undelegateAll(element);
releaseCallbacks(element);
runReleaseHooks(element);
if(_suspended)return;
if(!_poolable.has(element))return;
const tag=element.tagName.toLowerCase();
if(!POOLABLE_TAGS.has(tag))return;
let pool=_pools.get(tag);
if(!pool){
pool=[];
_pools.set(tag,pool);
}
if(pool.length>=MAX_POOL_SIZE)return;
cleanElement(element);
pool.push(element);
}
function releaseTree(root){
if(!root||!root.tagName)return;
if('lastElementChild'in root){
for(let child=root.lastElementChild;child;){
const previous=child.previousElementSibling;
releaseTree(child);
child=previous;
}
}else{
const children=root.children;
for(let i=children.length-1;i>=0;i--)releaseTree(children[i]);
}
releaseElement(root);
}
function releaseChildren(container){
if(!container)return;
const children=Array.from(container.children);
container.textContent='';
for(const child of children){
releaseTree(child);
}
}
function cleanElement(element){
element.textContent='';
const attrs=element.attributes;
for(let i=attrs.length-1;i>=0;i--){
element.removeAttribute(attrs[i].name);
}
element.style.cssText='';
element._descriptor=undefined;
element._swiftuiTransition=undefined;
element._matchedGeometry=undefined;
element._lazyObserver=undefined;
element._delegatedEvents=undefined;
}
function getPoolStats(){
const poolSizes={};
for(const[tag,pool]of _pools){
poolSizes[tag]=pool.length;
}
return{
hits:_hits,
misses:_misses,
hitRate:_hits+_misses>0?(_hits/(_hits+_misses)*100).toFixed(1)+'%':'0%',
poolSizes,
totalPooled:Array.from(_pools.values()).reduce((sum,p)=>sum+p.length,0),
};
}
function clearPools(){
_pools.clear();
_hits=0;
_misses=0;
}
const ElementPool_default={
acquireElement,
releaseElement,
releaseTree,
releaseChildren,
getPoolStats,
clearPools,
};
;
;
;
class Animation{
constructor(options={}){
this._duration=options.duration??0.35;
this._timingFunction=options.timingFunction??'ease';
this._delay=options.delay??0;
this._repeatCount=options.repeatCount??1;
this._autoreverses=options.autoreverses??false;
}
get duration(){
return this._duration;
}
get timingFunction(){
return this._timingFunction;
}
get delay(){
return this._delay;
}
toCSS(){
return`all ${this._duration}s ${this._timingFunction} ${this._delay}s`;
}
toWAAPIOptions(){
return{
duration:this._duration*1000,
easing:this._timingFunction,
delay:this._delay*1000,
iterations:this._repeatCount===Infinity?Infinity:this._repeatCount,
direction:this._autoreverses?'alternate':'normal',
fill:'forwards',
};
}
animate(element,from,to,options={}){
if(!element)return null;
const properties=options.properties??Object.keys({...from,...to});
const compositorProperties=properties.filter(property=>
property==='transform'||property==='opacity'
);
if(compositorProperties.length>0){
element.style.willChange=compositorProperties.join(', ');
}
if(typeof element.animate==='function'){
try{
const player=element.animate([from,to],this.toWAAPIOptions());
player.onfinish=()=>{
Object.assign(element.style,to);
element.style.willChange='';
if(typeof options.completion==='function')options.completion();
};
return player;
}catch{
}
}
Object.assign(element.style,from);
element.style.transition=this.toCSS();
requestAnimationFrame(()=>{
requestAnimationFrame(()=>{
Object.assign(element.style,to);
});
});
return null;
}
static get default(){
return new Animation({duration:0.35,timingFunction:'ease'});
}
static linear(duration=0.35){
if(typeof duration==='object'){
return new Animation({...duration,timingFunction:'linear'});
}
return new Animation({duration,timingFunction:'linear'});
}
static easeIn(duration=0.35){
if(typeof duration==='object'){
return new Animation({...duration,timingFunction:'ease-in'});
}
return new Animation({duration,timingFunction:'ease-in'});
}
static easeOut(duration=0.35){
if(typeof duration==='object'){
return new Animation({...duration,timingFunction:'ease-out'});
}
return new Animation({duration,timingFunction:'ease-out'});
}
static easeInOut(duration=0.35){
if(typeof duration==='object'){
return new Animation({...duration,timingFunction:'ease-in-out'});
}
return new Animation({duration,timingFunction:'ease-in-out'});
}
static spring(options={}){
const{response=0.5,dampingFraction=0.825,blendDuration=0}=options;
let bezier;
if(dampingFraction<0.5){
bezier='cubic-bezier(0.5, 1.8, 0.5, 0.8)';
}else if(dampingFraction<0.8){
bezier='cubic-bezier(0.34, 1.56, 0.64, 1)';
}else if(dampingFraction<1){
bezier='cubic-bezier(0.22, 1, 0.36, 1)';
}else{
bezier='cubic-bezier(0.25, 0.1, 0.25, 1)';
}
return new Animation({duration:response,timingFunction:bezier});
}
static get interactiveSpring(){
return Animation.spring({response:0.15,dampingFraction:0.86});
}
static get smooth(){
return Animation.spring({response:0.5,dampingFraction:1});
}
static get snappy(){
return Animation.spring({response:0.3,dampingFraction:0.85});
}
static get bouncy(){
return Animation.spring({response:0.5,dampingFraction:0.7});
}
delay(delay){
return new Animation({
duration:this._duration,
timingFunction:this._timingFunction,
delay,
repeatCount:this._repeatCount,
autoreverses:this._autoreverses
});
}
speed(speed){
return new Animation({
duration:this._duration/speed,
timingFunction:this._timingFunction,
delay:this._delay,
repeatCount:this._repeatCount,
autoreverses:this._autoreverses
});
}
repeatCount(count,autoreverses=false){
return new Animation({
duration:this._duration,
timingFunction:this._timingFunction,
delay:this._delay,
repeatCount:count,
autoreverses
});
}
repeatForever(autoreverses=false){
return this.repeatCount(Infinity,autoreverses);
}
}
class AnyTransition{
constructor(options={}){
this._insertion=options.insertion??{};
this._removal=options.removal??{};
this._explicitAnimation=options.animation??null;
this._removalAnimation=options.removalAnimation??this._explicitAnimation;
this._animation=this._explicitAnimation??Animation.default;
}
get insertion(){
return this._insertion;
}
get removal(){
return this._removal;
}
static get opacity(){
return new AnyTransition({
insertion:{opacity:'0'},
removal:{opacity:'0'}
});
}
static scale(scale=0){
const scaleValue=typeof scale==='number'?scale:0;
return new AnyTransition({
insertion:{transform:`scale(${scaleValue})`},
removal:{transform:`scale(${scaleValue})`}
});
}
static get slide(){
return new AnyTransition({
insertion:{transform:'translateX(-100%)'},
removal:{transform:'translateX(100%)'}
});
}
static move(edge){
const transforms={
top:'translateY(-100%)',
bottom:'translateY(100%)',
leading:'translateX(-100%)',
trailing:'translateX(100%)'
};
const transform=transforms[edge]??transforms.leading;
return new AnyTransition({
insertion:{transform},
removal:{transform}
});
}
static push(edge){
return AnyTransition.move(edge);
}
static get identity(){
return new AnyTransition({
insertion:{},
removal:{}
});
}
combined(other){
return new AnyTransition({
insertion:{...this._insertion,...other._insertion},
removal:{...this._removal,...other._removal},
animation:this._explicitAnimation??other._explicitAnimation,
removalAnimation:this._removalAnimation??other._removalAnimation
});
}
static asymmetric(insertion,removal){
return new AnyTransition({
insertion:insertion._insertion,
removal:removal._removal,
removalAnimation:removal._removalAnimation
});
}
animation(animation){
return new AnyTransition({
insertion:this._insertion,
removal:this._removal,
animation
});
}
}
function Namespace(){
const id=nextElementId('ns');
return{
id,
name(viewId){
return`${id}-${viewId}`;
}
};
}
let _isAnimating=false;
let _currentAnimation=Animation.default;
let _animationTransaction=null;
function isAnimating(){
return _isAnimating;
}
function currentAnimation(){
return _isAnimating?_currentAnimation:null;
}
function withAnimation(animationOrBody,body){
return animate(animationOrBody,body);
}
function totalMilliseconds(animation){
const delay=typeof animation._delay==='number'?animation._delay:0;
return(animation.duration+delay)*1000;
}
function animate(animationOrBody,body,completion){
let animation=Animation.default;
let updateFn=animationOrBody;
let completionFn=body;
if(animationOrBody instanceof Animation){
animation=animationOrBody;
updateFn=body;
completionFn=completion;
}
if(typeof updateFn!=='function'){
return Promise.resolve();
}
if(prefersReducedMotion()){
if(typeof updateFn==='function')updateFn();
if(typeof completionFn==='function')completionFn();
return Promise.resolve();
}
_isAnimating=true;
_currentAnimation=animation;
return new Promise((resolve)=>{
requestAnimationFrame(()=>{
requestAnimationFrame(()=>{
updateFn();
const totalMs=totalMilliseconds(animation);
setTimeout(()=>{
_isAnimating=false;
_currentAnimation=null;
if(typeof completionFn==='function')completionFn();
resolve();
},totalMs);
});
});
});
}
function animateStyles(element,animationOrStyles=Animation.default,stylesOrOptions={},maybeOptions={}){
if(!element)return Promise.resolve();
const animation=animationOrStyles instanceof Animation
?animationOrStyles
:(_currentAnimation??Animation.default);
const styles=animationOrStyles instanceof Animation
?stylesOrOptions
:animationOrStyles;
const options=animationOrStyles instanceof Animation
?maybeOptions
:stylesOrOptions;
const properties=Array.isArray(options.properties)
?options.properties
:typeof options.properties==='string'
?[options.properties]
:Object.keys(styles);
const compositorProperties=properties.filter(property=>
property==='transform'||property==='opacity'
);
if(compositorProperties.length>0){
element.style.willChange=compositorProperties.join(', ');
}
if(typeof element.animate==='function'){
const from={};
const computed=getComputedStyle(element);
for(const property of properties){
from[property]=computed[property]||element.style[property]||'';
}
try{
const player=element.animate([from,styles],animation.toWAAPIOptions());
player.onfinish=()=>{
Object.assign(element.style,styles);
element.style.willChange='';
if(typeof options.completion==='function')options.completion();
};
return player.finished.catch(()=>{});
}catch{
}
}
const transition=properties
.map(property=>`${property} ${animation.duration}s ${animation.timingFunction} ${animation._delay??0}s`)
.join(', ');
element.style.transition=transition;
return animate(animation,()=>{
Object.assign(element.style,styles);
},()=>{
element.style.willChange='';
if(typeof options.completion==='function')options.completion();
});
}
function animationModifier(animation,value){
const anim=animation===null
?null
:(animation instanceof Animation?animation:Animation.default);
return{
animation:anim,
value,
apply(element){
element.style.transition=anim?anim.toCSS():'none';
}
};
}
function transitionModifier(transition){
const trans=transition instanceof AnyTransition?transition:AnyTransition.opacity;
return{
transition:trans,
apply(element){
element._swiftuiTransition=trans;
if(!_isAnimating)return undefined;
const animation=_currentAnimation??Animation.default;
const insertion=trans.insertion;
const previous={};
for(const key of Object.keys(insertion))previous[key]=element.style[key]||'';
Object.assign(element.style,insertion);
if(typeof requestAnimationFrame!=='function'){
Object.assign(element.style,previous);
return undefined;
}
const frame=requestAnimationFrame(()=>{
element.style.transition=animation.toCSS();
Object.assign(element.style,previous);
});
return()=>{
if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(frame);
};
}
};
}
function transitionTargets(node,out=[]){
if(!node||node.nodeType!==1)return out;
if(node._swiftuiTransition){
out.push(node);
return out;
}
const dataset=node.dataset;
if(dataset&&(dataset.modifierLayer!==undefined||dataset.navigationScreen!==undefined)){
transitionTargets(node.children?.[0],out);
}else if(node.style&&node.style.display==='contents'&&node.children){
for(const child of Array.from(node.children))transitionTargets(child,out);
}
return out;
}
const _lingering=new WeakSet();
function hasRemovalTransition(node){
if(node.nodeType!==1)return false;
return!!node._swiftuiTransition||_lingering.has(node)
||node.hasAttribute('data-modifier-layer')||node.hasAttribute('data-navigation-screen')
||node.style?.display==='contents';
}
function removeWithTransition(node,finish){
if(!node||node.nodeType!==1)return false;
if(_lingering.has(node))return true;
const targets=transitionTargets(node);
if(targets.length===0||!node.isConnected||prefersReducedMotion())return false;
const plays=[];
let longest=0;
for(const target of targets){
const trans=target._swiftuiTransition;
const animation=_isAnimating?(_currentAnimation??Animation.default):trans._removalAnimation;
const removal=trans.removal;
if(!animation||!removal||Object.keys(removal).length===0)continue;
plays.push({target,animation,removal});
longest=Math.max(longest,totalMilliseconds(animation));
}
if(plays.length===0)return false;
_lingering.add(node);
node.style.pointerEvents='none';
if(typeof node.setAttribute==='function')node.setAttribute('aria-hidden','true');
const players=[];
const cssPlays=[];
let frame=null;
let timer=null;
let done=false;
const end=(removeNow)=>{
if(done)return;
done=true;
_lingering.delete(node);
if(timer)clearTimeout(timer);
if(frame!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(frame);
for(const player of players){
try{player.cancel();}catch{}
}
if(removeNow)finish();
};
for(const play of plays){
if(typeof play.target.animate==='function'){
try{
players.push(play.target.animate([play.removal],{
...play.animation.toWAAPIOptions(),
iterations:1,
direction:'normal',
fill:'forwards'
}));
continue;
}catch{
}
}
play.target.style.transition=play.animation.toCSS();
cssPlays.push(play);
}
if(cssPlays.length>0){
const toRemoval=()=>{
frame=null;
for(const play of cssPlays)Object.assign(play.target.style,play.removal);
};
if(typeof requestAnimationFrame==='function')frame=requestAnimationFrame(toRemoval);
else toRemoval();
}
timer=setTimeout(()=>{
timer=null;
end(true);
},longest);
onRelease(node,()=>end(false));
return true;
}
function matchedGeometryModifier(id,namespace,options={}){
const{isSource=true}=options;
const transitionName=namespace&&typeof namespace.name==='function'
?namespace.name(id)
:String(id);
return{
id,
namespace,
isSource,
apply(element){
element.style.viewTransitionName=transitionName;
element._matchedGeometry={
id,
namespace:namespace?.id,
isSource
};
}
};
}
function isViewTransitionSupported(){
return typeof document!=='undefined'&&
typeof document.startViewTransition==='function';
}
function prefersReducedMotion(){
if(typeof window==='undefined'||typeof window.matchMedia!=='function')return false;
return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function promoteToGPULayer(element){
if(!element)return;
if(!element.style.transform||element.style.transform==='none'){
element.style.transform='translateZ(0)';
}
element.style.backfaceVisibility='hidden';
}
function demoteFromGPULayer(element){
if(!element)return;
element.style.willChange='';
element.style.backfaceVisibility='';
if(element.style.transform==='translateZ(0)'){
element.style.transform='';
}
}
function getAnimationStyles(){
return`
/* SwiftUI-For-Web Animation Styles */

/* View Transition API customization */
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: var(--swiftui-animation-duration, 0.35s);
  animation-timing-function: var(--swiftui-animation-timing, ease);
}

/* Default fade transition */
::view-transition-old(root) {
  animation-name: swiftui-fade-out;
}

::view-transition-new(root) {
  animation-name: swiftui-fade-in;
}

@keyframes swiftui-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes swiftui-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Slide transitions */
@keyframes swiftui-slide-in-right {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

@keyframes swiftui-slide-out-left {
  from { transform: translateX(0); }
  to { transform: translateX(-100%); }
}

@keyframes swiftui-slide-in-left {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

@keyframes swiftui-slide-out-right {
  from { transform: translateX(0); }
  to { transform: translateX(100%); }
}

/* Scale transitions */
@keyframes swiftui-scale-in {
  from { transform: scale(0); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@keyframes swiftui-scale-out {
  from { transform: scale(1); opacity: 1; }
  to { transform: scale(0); opacity: 0; }
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
    transition: none !important;
  }

  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;
}
function injectAnimationStyles(){
if(typeof document==='undefined'||typeof document.getElementById!=='function'||!document.head)return;
if(document.getElementById('swiftui-animation-styles'))return;
const style=document.createElement('style');
style.id='swiftui-animation-styles';
style.textContent=getAnimationStyles();
document.head.appendChild(style);
}
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
if(document.readyState==='loading'){
document.addEventListener('DOMContentLoaded',injectAnimationStyles);
}else{
injectAnimationStyles();
}
}
const Animation_default={
Animation,
AnyTransition,
Namespace,
animate,
animateStyles,
withAnimation,
isAnimating,
currentAnimation,
isViewTransitionSupported,
prefersReducedMotion,
getAnimationStyles,
injectAnimationStyles,
promoteToGPULayer,
demoteFromGPULayer
};
;
function listenerGroup(){
const removers=[];
return{
on(target,type,handler,options){
target.addEventListener(type,handler,options);
removers.push(()=>target.removeEventListener(type,handler,options));
},
dispose(){
while(removers.length)removers.pop()();
}
};
}
const GestureMask=Object.freeze({
all:'all',
gesture:'gesture',
subviews:'subviews',
none:'none'
});
const _claims=new WeakMap();
let _claimCount=0;
function claimsOf(element){
let claims=_claims.get(element);
if(!claims){
claims={high:new Map(),mask:0};
_claims.set(element,claims);
}
return claims;
}
function claim(element,update,undo){
const claims=claimsOf(element);
update(claims);
_claimCount++;
let done=false;
return()=>{
if(done)return;
done=true;
undo(claims);
_claimCount--;
};
}
function claimHighPriority(element,kind){
return claim(
element,
(claims)=>claims.high.set(kind,(claims.high.get(kind)||0)+1),
(claims)=>claims.high.set(kind,claims.high.get(kind)-1)
);
}
function claimSubviewMask(element){
return claim(element,(claims)=>{claims.mask++;},(claims)=>{claims.mask--;});
}
function gestureAllowed(element,kind,priority='normal'){
if(_claimCount===0||!element)return true;
for(let node=element;node;node=node.parentElement){
const claims=_claims.get(node);
if(!claims)continue;
const high=claims.high.get(kind)>0;
if(node===element){
if(high&&priority==='normal')return false;
}else if(high||claims.mask>0){
return false;
}
}
return true;
}
class GestureBase{
constructor(){
this._onChangedHandler=null;
this._onEndedHandler=null;
}
onChanged(handler){
this._onChangedHandler=handler;
return this;
}
onEnded(handler){
this._onEndedHandler=handler;
return this;
}
_apply(element){
}
}
class TapGestureRecognizer extends GestureBase{
constructor(count=1){
super();
this._count=count;
}
get _kind(){return'tap';}
_apply(element,{priority='normal'}={}){
element.style.cursor='pointer';
element.style.userSelect='none';
const listeners=listenerGroup();
let tapCount=0;
let tapTimer=null;
listeners.on(element,'click',(e)=>{
if(!gestureAllowed(element,'tap',priority))return;
const value={location:{x:e.clientX,y:e.clientY}};
if(this._count===1){
if(this._onEndedHandler)this._onEndedHandler(value);
return;
}
tapCount++;
if(tapTimer)clearTimeout(tapTimer);
tapTimer=null;
if(tapCount===this._count){
tapCount=0;
if(this._onEndedHandler)this._onEndedHandler(value);
}else{
tapTimer=setTimeout(()=>{tapCount=0;tapTimer=null;},300);
}
});
return()=>{
if(tapTimer)clearTimeout(tapTimer);
listeners.dispose();
};
}
}
function TapGesture(count=1){
return new TapGestureRecognizer(count);
}
class LongPressGestureRecognizer extends GestureBase{
constructor(options={}){
super();
this._minimumDuration=(options.minimumDuration??0.5)*1000;
this._maximumDistance=options.maximumDistance??10;
}
get _kind(){return'longPress';}
_apply(element,{priority='normal'}={}){
element.style.cursor='pointer';
element.style.userSelect='none';
element.style.webkitTouchCallout='none';
const listeners=listenerGroup();
let timer=null;
let feedbackTimer=null;
let startLocation=null;
const cancel=()=>{
if(timer)clearTimeout(timer);
timer=null;
startLocation=null;
};
const startHandler=(e)=>{
if(!gestureAllowed(element,'longPress',priority))return;
const point=e.touches?e.touches[0]:e;
startLocation={x:point.clientX,y:point.clientY};
if(timer)clearTimeout(timer);
timer=setTimeout(()=>{
timer=null;
if(!gestureAllowed(element,'longPress',priority))return;
const value={location:startLocation,startLocation};
if(this._onChangedHandler)this._onChangedHandler(value);
if(this._onEndedHandler)this._onEndedHandler(value);
element.style.opacity='0.7';
feedbackTimer=setTimeout(()=>{
feedbackTimer=null;
element.style.opacity='1';
},100);
},this._minimumDuration);
};
const moveHandler=(e)=>{
if(!startLocation||!timer)return;
const point=e.touches?e.touches[0]:e;
const distance=Math.hypot(point.clientX-startLocation.x,point.clientY-startLocation.y);
if(distance>this._maximumDistance)cancel();
};
listeners.on(element,'mousedown',startHandler);
listeners.on(element,'mousemove',moveHandler);
listeners.on(element,'mouseup',cancel);
listeners.on(element,'mouseleave',cancel);
listeners.on(element,'touchstart',startHandler,{passive:true});
listeners.on(element,'touchmove',moveHandler,{passive:true});
listeners.on(element,'touchend',cancel);
listeners.on(element,'touchcancel',cancel);
listeners.on(element,'contextmenu',(e)=>e.preventDefault());
return()=>{
cancel();
if(feedbackTimer)clearTimeout(feedbackTimer);
listeners.dispose();
};
}
}
function LongPressGesture(options={}){
return new LongPressGestureRecognizer(options);
}
class DragGestureRecognizer extends GestureBase{
constructor(options={}){
super();
this._minimumDistance=options.minimumDistance??10;
this._coordinateSpace=options.coordinateSpace??'local';
}
get _kind(){return'drag';}
_apply(element,{priority='normal'}={}){
element.style.cursor='grab';
element.style.userSelect='none';
const listeners=listenerGroup();
let isDragging=false;
let startLocation=null;
let currentLocation=null;
const getPoint=(e)=>{
const point=e.touches?e.touches[0]:e;
return{x:point.clientX,y:point.clientY};
};
const createValue=(point)=>({
startLocation,
location:point,
translation:{
width:point.x-startLocation.x,
height:point.y-startLocation.y
},
velocity:{width:0,height:0},
time:Date.now()
});
const startHandler=(e)=>{
if(!gestureAllowed(element,'drag',priority))return;
startLocation=getPoint(e);
currentLocation=startLocation;
element.style.cursor='grabbing';
};
const moveHandler=(e)=>{
if(!startLocation)return;
const point=getPoint(e);
const distance=Math.hypot(point.x-startLocation.x,point.y-startLocation.y);
if(!isDragging&&distance>=this._minimumDistance){
isDragging=true;
}
if(isDragging){
currentLocation=point;
if(this._onChangedHandler)this._onChangedHandler(createValue(point));
if(e.cancelable)e.preventDefault();
}
};
const endHandler=()=>{
if(!startLocation)return;
if(isDragging&&currentLocation&&this._onEndedHandler){
this._onEndedHandler(createValue(currentLocation));
}
isDragging=false;
startLocation=null;
currentLocation=null;
element.style.cursor='grab';
};
const doc=element.ownerDocument||document;
listeners.on(element,'mousedown',startHandler);
listeners.on(doc,'mousemove',moveHandler);
listeners.on(doc,'mouseup',endHandler);
listeners.on(element,'touchstart',startHandler,{passive:true});
listeners.on(element,'touchmove',moveHandler,{passive:false});
listeners.on(element,'touchend',endHandler);
listeners.on(element,'touchcancel',endHandler);
return listeners.dispose;
}
}
function DragGesture(options={}){
return new DragGestureRecognizer(options);
}
class MagnificationGestureRecognizer extends GestureBase{
constructor(options={}){
super();
this._minimumScaleDelta=options.minimumScaleDelta??0.01;
}
get _kind(){return'magnification';}
_apply(element,{priority='normal'}={}){
element.style.touchAction='none';
const listeners=listenerGroup();
let initialDistance=null;
let magnification=1;
const getDistance=(t1,t2)=>Math.hypot(t2.clientX-t1.clientX,t2.clientY-t1.clientY);
const startHandler=(e)=>{
if(e.touches&&e.touches.length===2&&gestureAllowed(element,'magnification',priority)){
initialDistance=getDistance(e.touches[0],e.touches[1]);
magnification=1;
}
};
const moveHandler=(e)=>{
if(e.touches&&e.touches.length===2&&initialDistance){
magnification=getDistance(e.touches[0],e.touches[1])/initialDistance;
if(this._onChangedHandler)this._onChangedHandler({magnification,velocity:0});
e.preventDefault();
}
};
const endHandler=()=>{
if(initialDistance&&this._onEndedHandler){
this._onEndedHandler({magnification,velocity:0});
}
initialDistance=null;
};
listeners.on(element,'touchstart',startHandler,{passive:true});
listeners.on(element,'touchmove',moveHandler,{passive:false});
listeners.on(element,'touchend',endHandler);
listeners.on(element,'touchcancel',endHandler);
listeners.on(element,'wheel',(e)=>{
if(e.ctrlKey&&gestureAllowed(element,'magnification',priority)){
e.preventDefault();
magnification*=e.deltaY>0?0.9:1.1;
if(this._onChangedHandler)this._onChangedHandler({magnification,velocity:0});
}
},{passive:false});
return listeners.dispose;
}
}
function MagnificationGesture(options={}){
return new MagnificationGestureRecognizer(options);
}
class RotationGestureRecognizer extends GestureBase{
constructor(options={}){
super();
this._minimumAngleDelta=options.minimumAngleDelta??0.01;
}
get _kind(){return'rotation';}
_apply(element,{priority='normal'}={}){
element.style.touchAction='none';
const listeners=listenerGroup();
let initialAngle=null;
let rotation=0;
const getAngle=(t1,t2)=>Math.atan2(t2.clientY-t1.clientY,t2.clientX-t1.clientX);
const startHandler=(e)=>{
if(e.touches&&e.touches.length===2&&gestureAllowed(element,'rotation',priority)){
initialAngle=getAngle(e.touches[0],e.touches[1]);
rotation=0;
}
};
const moveHandler=(e)=>{
if(e.touches&&e.touches.length===2&&initialAngle!==null){
rotation=getAngle(e.touches[0],e.touches[1])-initialAngle;
if(this._onChangedHandler)this._onChangedHandler({rotation,velocity:0});
e.preventDefault();
}
};
const endHandler=()=>{
if(initialAngle!==null&&this._onEndedHandler){
this._onEndedHandler({rotation,velocity:0});
}
initialAngle=null;
};
listeners.on(element,'touchstart',startHandler,{passive:true});
listeners.on(element,'touchmove',moveHandler,{passive:false});
listeners.on(element,'touchend',endHandler);
listeners.on(element,'touchcancel',endHandler);
return listeners.dispose;
}
}
function RotationGesture(options={}){
return new RotationGestureRecognizer(options);
}
function gestureModifier(gesture,options={}){
const including=options?.including??GestureMask.all;
const priority=options?.priority??'normal';
return{
gesture,
including,
priority,
apply(element){
const disposers=[];
if(including===GestureMask.gesture||including===GestureMask.none){
disposers.push(claimSubviewMask(element));
}
const enabled=including===GestureMask.all||including===GestureMask.gesture;
if(enabled&&gesture&&typeof gesture._apply==='function'){
if(priority==='high'&&gesture._kind)disposers.push(claimHighPriority(element,gesture._kind));
const dispose=gesture._apply(element,{priority});
if(typeof dispose==='function')disposers.push(dispose);
}
if(disposers.length===0)return undefined;
return()=>{
while(disposers.length)disposers.pop()();
};
}
};
}
function simultaneousGestureModifier(gesture,options={}){
return gestureModifier(gesture,{...options,priority:'simultaneous'});
}
function highPriorityGestureModifier(gesture,options={}){
return gestureModifier(gesture,{...options,priority:'high'});
}
function longPressGestureModifier(handler,options={}){
return gestureModifier(LongPressGesture(options).onEnded(handler));
}
function dragGestureModifier(onChanged,onEnded){
const gesture=DragGesture();
if(onChanged)gesture.onChanged(onChanged);
if(onEnded)gesture.onEnded(onEnded);
return gestureModifier(gesture);
}
const Gesture_default={
TapGesture,
LongPressGesture,
DragGesture,
MagnificationGesture,
RotationGesture
};
;
;
;
;
function chainable(descriptor,extras=null){
const wrap=(next)=>chainable(next,extras);
const add=(type,value)=>wrap(addModifier(descriptor,createModifier(type,value)));
const withProps=(changes)=>wrap(createDescriptor(
descriptor.type,
{...descriptor.props,...changes},
descriptor.children,
descriptor.key,
descriptor.modifiers
));
const chain=Object.create(null);
Object.assign(chain,descriptor);
if(descriptor._source)Object.defineProperty(chain,'_source',{value:descriptor._source,enumerable:false});
chain.environment=(key,value)=>add(ModifierType.ENVIRONMENT,{values:[[key,value]],objects:[]});
chain.environmentObject=(object)=>add(ModifierType.ENVIRONMENT,{values:[],objects:[object]});
chain.padding=(value)=>add(ModifierType.PADDING,value);
chain.frame=(options={})=>add(ModifierType.FRAME,options);
chain.foregroundColor=(color)=>add(ModifierType.FOREGROUND_COLOR,color);
chain.background=(color)=>add(ModifierType.BACKGROUND,color);
chain.font=(font)=>add(ModifierType.FONT,font);
chain.opacity=(value)=>add(ModifierType.OPACITY,value);
chain.cornerRadius=(radius)=>add(ModifierType.CORNER_RADIUS,radius);
chain.border=(color,width=1)=>add(ModifierType.BORDER,{color,width});
chain.shadow=(options={})=>add(ModifierType.SHADOW,options);
chain.clipShape=(shape)=>add(ModifierType.CLIP_SHAPE,shape);
chain.mask=(mask,alignment='center')=>add(ModifierType.MASK,{shape:mask,alignment});
chain.contentShape=(shape,eoFill=false)=>add(ModifierType.CONTENT_SHAPE,{shape,eoFill});
chain.animation=(animation,value)=>add(ModifierType.ANIMATION,animationModifier(animation,value));
chain.transition=(transition)=>add(ModifierType.TRANSITION,transitionModifier(transition));
chain.matchedGeometryEffect=(id,namespace,options={})=>
add(ModifierType.MATCHED_GEOMETRY,matchedGeometryModifier(id,namespace,options));
chain.gesture=(gesture,options)=>add(ModifierType.GESTURE,gestureModifier(gesture,options));
chain.simultaneousGesture=(gesture,options)=>add(ModifierType.GESTURE,simultaneousGestureModifier(gesture,options));
chain.highPriorityGesture=(gesture,options)=>add(ModifierType.GESTURE,highPriorityGestureModifier(gesture,options));
chain.onLongPressGesture=(handler,options={})=>add(ModifierType.GESTURE,longPressGestureModifier(handler,options));
chain.onDrag=(onChanged,onEnded)=>add(ModifierType.GESTURE,dragGestureModifier(onChanged,onEnded));
chain.colorEffect=(shader,opts)=>add(ModifierType.COLOR_EFFECT,{shader,...(opts||{})});
chain.distortionEffect=(shader,opts)=>add(ModifierType.DISTORTION_EFFECT,{shader,...(opts||{})});
chain.layerEffect=(shader,opts)=>add(ModifierType.LAYER_EFFECT,{shader,...(opts||{})});
chain.onTapGesture=(handler)=>add(ModifierType.ON_TAP,handler);
chain.onAppear=(handler)=>add(ModifierType.ON_APPEAR,handler);
chain.onDisappear=(handler)=>add(ModifierType.ON_DISAPPEAR,handler);
chain.onChange=(of,optionsOrAction,action)=>add(ModifierType.ON_CHANGE,{of,optionsOrAction,action});
chain.task=(optionsOrAction,action)=>add(ModifierType.TASK,{optionsOrAction,action});
chain.searchable=(text,options={})=>add(ModifierType.SEARCHABLE,{text,options});
chain.sheet=(isPresented,optionsOrContent,content)=>add(ModifierType.SHEET,{isPresented,optionsOrContent,content});
chain.fullScreenCover=(isPresented,optionsOrContent,content)=>add(ModifierType.PRESENTATION,{kind:'fullScreenCover',isPresented,optionsOrContent,content});
chain.alert=(title,isPresented,options)=>add(ModifierType.PRESENTATION,{kind:'alert',title,isPresented,options});
chain.confirmationDialog=(title,isPresented,options)=>add(ModifierType.PRESENTATION,{kind:'confirmationDialog',title,isPresented,options});
chain.accessibilityLabel=(label)=>add(ModifierType.ACCESSIBILITY_LABEL,label);
chain.accessibilityValue=(value)=>add(ModifierType.ACCESSIBILITY_VALUE,value);
chain.accessibilityHint=(hint)=>add(ModifierType.ACCESSIBILITY_HINT,hint);
chain.accessibilityIdentifier=(identifier)=>add(ModifierType.ACCESSIBILITY_IDENTIFIER,identifier);
chain.id=(key)=>wrap(setKey(descriptor,key));
chain.tag=(value)=>add(ModifierType.TAG,value);
chain.tabItem=(builder)=>withProps({_tabItem:builder});
chain.navigationTitle=(title)=>add(ModifierType.NAVIGATION_TITLE,title);
chain.modifier=(mod)=>add(ModifierType.CUSTOM,mod);
if(extras)Object.defineProperties(chain,Object.getOwnPropertyDescriptors(extras({descriptor,wrap,add,withProps})));
return Object.freeze(chain);
}
;
const Chainable_default=chainable;
;
;
const RANGE_ROLES=new Set(['slider','spinbutton','progressbar','meter','scrollbar']);
const VOID_TAGS=new Set(['input','img','textarea','select','hr','br','area','video','audio','canvas','iframe']);
function isVoid(element){
return VOID_TAGS.has(String(element.tagName||'').toLowerCase());
}
function nativeName(element){
return element.getAttribute?.('alt')||element.getAttribute?.('placeholder')||element.getAttribute?.('title')||'';
}
function isRange(element){
const role=element.getAttribute?.('role');
if(role)return RANGE_ROLES.has(role);
const tag=String(element.tagName||'').toLowerCase();
if(tag==='progress'||tag==='meter')return true;
if(tag==='input')return element.type==='range'||element.type==='number';
return false;
}
function visuallyHide(node){
node.className='swiftui-visually-hidden';
Object.assign(node.style,{
position:'absolute',
width:'1px',
height:'1px',
margin:'-1px',
padding:'0',
overflow:'hidden',
clip:'rect(0 0 0 0)',
whiteSpace:'nowrap',
border:'0',
});
}
function applyAccessibilityLabel(element,label){
element._accessibilityLabel=label;
const value=element._accessibilityValue;
element.setAttribute('aria-label',value&&!isRange(element)?`${label}, ${value}`:label);
element._accessibilityValueNode?.remove?.();
element._accessibilityValueNode=null;
}
function applyAccessibilityValue(element,value){
element._accessibilityValue=value;
if(isRange(element)){
element.setAttribute('aria-valuetext',value);
return;
}
if(element._accessibilityLabel!==undefined){
element.setAttribute('aria-label',`${element._accessibilityLabel}, ${value}`);
return;
}
if(isVoid(element)){
const base=nativeName(element);
element.setAttribute('aria-label',base?`${base}, ${value}`:value);
return;
}
let node=element._accessibilityValueNode;
if(!node){
node=document.createElement('span');
node.dataset.accessibilityValue='';
visuallyHide(node);
element.appendChild(node);
element._accessibilityValueNode=node;
}
node.textContent=`, ${value}`;
}
function applyAccessibilityHint(element,hint){
if(isVoid(element)){
applyVoidHint(element,hint);
return;
}
let node=element._accessibilityHintNode;
if(!node){
node=document.createElement('span');
node.id=nextElementId('swiftui-hint');
node.dataset.accessibilityHint='';
node.hidden=true;
element.appendChild(node);
element._accessibilityHintNode=node;
const described=element.getAttribute('aria-describedby');
element.setAttribute('aria-describedby',described?`${described} ${node.id}`:node.id);
}
node.textContent=hint;
}
function applyVoidHint(element,hint){
element.setAttribute('aria-description',hint);
}
function restoreAccessibilityNodes(element){
for(const node of[element._accessibilityValueNode,element._accessibilityHintNode]){
if(node&&node.parentNode!==element&&!isVoid(element))element.appendChild(node);
}
}
;
;
const HTML_NS='http://www.w3.org/1999/xhtml';
const WINDOW=32;
const ABANDON=64;
let _cursor=null;
function serverElements(container){
const list=[];
const ends=[];
const visit=(node)=>{
for(let child=node.firstElementChild;child;child=child.nextElementSibling){
const index=list.length;
list.push(child);
ends.push(0);
visit(child);
ends[index]=list.length;
}
};
visit(container);
return{list,ends};
}
function createCursor(container){
const{list,ends}=serverElements(container);
const claimed=new Uint8Array(list.length);
const frames=[];
let low=0;
let high=-1;
let claims=0;
const dirty=[];
const scope=()=>{
for(let i=frames.length-2;i>=0;i--){
if(frames[i]>=0)return frames[i];
}
return-1;
};
const claim=(namespace,tag)=>{
const name=String(tag).toLowerCase();
const parent=scope();
const start=Math.max(low,parent+1);
const end=Math.min(parent>=0?ends[parent]:list.length,Math.max(high,start)+WINDOW+1);
for(let i=start;i<end;i++){
if(claimed[i])continue;
const node=list[i];
if(node.localName!==name||(node.namespaceURI||HTML_NS)!==namespace)continue;
claimed[i]=1;
claims++;
if(i>high)high=i;
while(low<list.length&&(claimed[low]||high-low>ABANDON))low++;
if(frames.length&&frames[frames.length-1]<0)frames[frames.length-1]=i;
empty(node,dirty);
return node;
}
return null;
};
return{
claim,
enter(){frames.push(-1);},
exit(){frames.pop();},
dirty,
get claims(){return claims;},
get total(){return list.length;},
};
}
function isHydrating(){
return _cursor!==null;
}
function hydrationFrame(fn){
const cursor=_cursor;
cursor.enter();
try{
return fn();
}finally{
cursor.exit();
}
}
function withoutHydration(fn){
const cursor=_cursor;
_cursor=null;
try{
return fn();
}finally{
_cursor=cursor;
}
}
function empty(node,dirty){
if((node.localName==='input'||node.localName==='textarea')&&node.type!=='file'){
const box=node.type==='checkbox'||node.type==='radio';
const initial=box?node.defaultChecked:node.defaultValue;
const current=box?node.checked:node.value;
if(current!==initial)dirty.push([node,box?'checked':'value',initial,current]);
}
for(let i=node.attributes.length-1;i>=0;i--)node.removeAttribute(node.attributes[i].name);
while(node.firstChild)node.removeChild(node.firstChild);
}
function recordViewState(container){
const active=typeof document!=='undefined'?document.activeElement:null;
const focus=active&&active!==container&&container.contains(active)?{element:active,selection:null}:null;
if(focus&&typeof active.selectionStart==='number'){
try{
focus.selection=[active.selectionStart,active.selectionEnd,active.selectionDirection];
}catch{}
}
const scrolled=[];
for(const element of container.querySelectorAll?.('*')??[]){
if(element.scrollTop||element.scrollLeft)scrolled.push([element,element.scrollTop,element.scrollLeft]);
}
return{focus,scrolled};
}
function restoreViewState(container,{focus,scrolled}){
for(const[element,top,left]of scrolled){
if(!element.isConnected)continue;
element.scrollTop=top;
element.scrollLeft=left;
}
if(!focus)return false;
const{element,selection}=focus;
if(!element.isConnected||!container.contains(element))return false;
if(document.activeElement!==element)element.focus?.({preventScroll:true});
if(selection&&typeof element.setSelectionRange==='function'){
try{
element.setSelectionRange(selection[0],selection[1],selection[2]||undefined);
}catch{}
}
return document.activeElement===element;
}
function hydrate(container,render){
const state=recordViewState(container);
const cursor=createCursor(container);
const doc=document;
const ownCreate=Object.prototype.hasOwnProperty.call(doc,'createElement');
const ownCreateNS=Object.prototype.hasOwnProperty.call(doc,'createElementNS');
const create=doc.createElement;
const createNS=doc.createElementNS;
const previous=_cursor;
_cursor=cursor;
doc.createElement=function createElement(tag,options){
return(_cursor===cursor&&cursor.claim(HTML_NS,tag))||create.call(doc,tag,options);
};
doc.createElementNS=function createElementNS(namespace,tag,options){
return(_cursor===cursor&&cursor.claim(namespace||HTML_NS,tag))||createNS.call(doc,namespace,tag,options);
};
let element;
try{
element=withoutPooling(render);
}finally{
_cursor=previous;
if(ownCreate)doc.createElement=create;
else delete doc.createElement;
if(ownCreateNS)doc.createElementNS=createNS;
else delete doc.createElementNS;
}
return{
element,
claims:cursor.claims,
total:cursor.total,
restore:()=>{
for(const[node,key,initial,typed]of cursor.dirty){
if(!node.isConnected||node[key]!==initial)continue;
node[key]=typed;
node.dispatchEvent(new Event(key==='value'?'input':'change',{bubbles:true}));
}
return restoreViewState(container,state);
},
};
}
;
;
let currentComputation=null;
let currentOwner=null;
let untrackDepth=0;
;
function notifyObservers(node){
if(node.observers.size===0)return;
const list=[];
for(const comp of node.observers)list.push(comp);
for(let i=0;i<list.length;i++){
const comp=list[i];
if(!comp.disposed)scheduleWork(comp.execute,comp.lane);
}
}
function createEffect(fn,options){
const comp=createComputation(fn,currentOwner,options,false);
comp.execute();
return()=>disposeComputation(comp);
}
;
function createComputation(fn,owner,options,pure){
const comp={
fn,
source:null,
sources:null,
cleanups:null,
children:null,
owner,
disposed:false,
lane:(options&&options.lane!==undefined)?options.lane:DefaultLane,
pure:!!pure,
execute:null,
};
comp.execute=function execute(){
if(comp.disposed)return;
cleanupComputation(comp);
const prevComp=currentComputation;
const prevOwner=currentOwner;
const prevUntrack=untrackDepth;
untrackDepth=0;
currentComputation=comp;
currentOwner=comp;
try{
comp.fn();
}finally{
currentComputation=prevComp;
currentOwner=prevOwner;
untrackDepth=prevUntrack;
}
};
if(owner){
(owner.children??=[]).push(comp);
}
return comp;
}
function cleanupComputation(comp){
if(comp.cleanups){
for(let i=0;i<comp.cleanups.length;i++){
try{
comp.cleanups[i]();
}catch(e){
console.error('[Signal] cleanup threw:',e);
}
}
comp.cleanups=null;
}
if(comp.children){
const kids=comp.children;
comp.children=null;
for(let i=0;i<kids.length;i++)disposeComputation(kids[i]);
}
if(comp.source){
comp.source.delete(comp);
comp.source=null;
}
if(comp.sources){
for(const observers of comp.sources)observers.delete(comp);
comp.sources=null;
}
}
function disposeComputation(comp){
if(comp.disposed)return;
comp.disposed=true;
cleanupComputation(comp);
}
function untrack(fn){
untrackDepth++;
try{
return fn();
}finally{
untrackDepth--;
}
}
;
function onCleanup(fn){
if(currentOwner){
(currentOwner.cleanups??=[]).push(fn);
}
}
function createRoot(fn){
const root={
fn:null,
source:null,
sources:null,
cleanups:null,
children:null,
owner:null,
disposed:false,
lane:DefaultLane,
pure:false,
execute:null,
isRoot:true,
contextParent:currentOwner,
};
const dispose=()=>disposeComputation(root);
const prevOwner=currentOwner;
currentOwner=root;
try{
return fn(dispose);
}finally{
currentOwner=prevOwner;
}
}
function runWithContext(entries,fn){
const parent=currentOwner;
const owner={
fn:null,
source:null,
sources:null,
cleanups:null,
children:null,
owner:parent,
disposed:false,
lane:DefaultLane,
pure:false,
execute:null,
context:entries,
unowned:!parent||parent.unowned===true,
};
if(parent)(parent.children??=[]).push(owner);
return runWithOwner(owner,fn);
}
const CONTEXT_NOT_FOUND=Object.freeze({found:false,value:undefined});
function readContext(key){
for(let owner=currentOwner;owner;owner=owner.owner||owner.contextParent){
if(owner.context&&owner.context.has(key)){
return{found:true,value:owner.context.get(key)};
}
}
return CONTEXT_NOT_FOUND;
}
function getOwner(){
if(currentOwner&&currentOwner.unowned)return null;
return currentOwner;
}
function runWithOwner(owner,fn){
const prev=currentOwner;
currentOwner=owner;
try{
return fn();
}finally{
currentOwner=prev;
}
}
function trackObservers(observers){
if(currentComputation&&untrackDepth===0){
subscribe(observers);
}
}
function subscribe(observers){
const comp=currentComputation;
if(comp.source===observers)return;
observers.add(comp);
if(!comp.source)comp.source=observers;
else(comp.sources??=new Set()).add(observers);
}
function notifyObserversSet(observers){
if(observers.size===0)return;
const list=[];
for(const comp of observers)list.push(comp);
for(let i=0;i<list.length;i++){
const comp=list[i];
if(!comp.disposed)scheduleWork(comp.execute,comp.lane);
}
}
function isTracking(){
return currentComputation!==null&&untrackDepth===0;
}
function isUntracked(){
return untrackDepth>0;
}
;
;
class Binding{
constructor(getter,setter){
this._get=getter;
this._set=setter;
}
get value(){
return this._get();
}
set value(newValue){
this._set(newValue);
}
get wrappedValue(){
return this._get();
}
set wrappedValue(newValue){
this._set(newValue);
}
transform(transform,reverseTransform){
return new Binding(
()=>transform(this._get()),
reverseTransform
?(newValue)=>this._set(reverseTransform(newValue))
:(newValue)=>this._set(newValue)
);
}
property(keyPath){
return new Binding(
()=>{
const value=this._get();
return value?value[keyPath]:undefined;
},
(newValue)=>{
const current=this._get();
if(current&&typeof current==='object'){
this._set({...current,[keyPath]:newValue});
}
}
);
}
index(index){
return new Binding(
()=>{
const value=this._get();
return Array.isArray(value)?value[index]:undefined;
},
(newValue)=>{
const current=this._get();
if(Array.isArray(current)){
const newArray=[...current];
newArray[index]=newValue;
this._set(newArray);
}
}
);
}
static constant(value){
return new Binding(
()=>value,
()=>{}
);
}
}
;
const Binding_default=Binding;
;
;
;
;
class ObservableObject{
constructor(){
this._subscribers=new Set();
this._propertySubscribers=new Map();
this._publishedProperties=new Map();
this._bindings=new Map();
this._notificationScheduled=false;
this._boundNotify=null;
this._batchDepth=0;
this._batchDirty=false;
this._propertyObservers=new Map();
}
_observersFor(name){
let set=this._propertyObservers.get(name);
if(!set){
set=new Set();
this._propertyObservers.set(name,set);
}
return set;
}
published(name,initialValue){
this._publishedProperties.set(name,initialValue);
Object.defineProperty(this,name,{
get:()=>{
trackObservers(this._observersFor(name));
return this._publishedProperties.get(name);
},
set:(newValue)=>{
const oldValue=this._publishedProperties.get(name);
if(oldValue!==newValue){
this._publishedProperties.set(name,newValue);
this._notifyPropertyChange(name,newValue,oldValue);
this._scheduleNotification();
notifyObserversSet(this._observersFor(name));
}
},
enumerable:true,
configurable:true
});
return this;
}
binding(propertyName){
if(!this._bindings.has(propertyName)){
const binding=new Binding(
()=>this[propertyName],
(value)=>{this[propertyName]=value;}
);
this._bindings.set(propertyName,binding);
}
return this._bindings.get(propertyName);
}
subscribe(callback){
this._subscribers.add(callback);
return()=>this._subscribers.delete(callback);
}
subscribeToProperty(propertyName,callback){
if(!this._propertySubscribers.has(propertyName)){
this._propertySubscribers.set(propertyName,new Set());
}
this._propertySubscribers.get(propertyName).add(callback);
return()=>this._propertySubscribers.get(propertyName).delete(callback);
}
_scheduleNotification(){
if(this._batchDepth>0){
this._batchDirty=true;
return;
}
if(this._notificationScheduled)return;
this._notificationScheduled=true;
if(!this._boundNotify){
this._boundNotify=()=>{
this._notificationScheduled=false;
this._notifyChange();
};
}
scheduleWork(this._boundNotify,DefaultLane);
}
_notifyChange(){
for(const callback of this._subscribers){
try{
callback(this);
}catch(e){
console.error('ObservableObject subscriber error:',e);
}
}
}
_notifyPropertyChange(propertyName,newValue,oldValue){
const subscribers=this._propertySubscribers.get(propertyName);
if(subscribers){
for(const callback of subscribers){
try{
callback(newValue,oldValue);
}catch(e){
console.error('ObservableObject property subscriber error:',e);
}
}
}
}
batch(updateFn){
this._batchDepth++;
this._batchDirty=false;
try{
updateFn();
}finally{
this._batchDepth--;
if(this._batchDepth===0&&this._batchDirty){
this._batchDirty=false;
this._scheduleNotification();
}
}
}
get publishedPropertyNames(){
return Array.from(this._publishedProperties.keys());
}
snapshot(){
const result={};
for(const[key,value]of this._publishedProperties){
result[key]=value;
}
return result;
}
restore(snapshot){
this.batch(()=>{
for(const key in snapshot){
if(this._publishedProperties.has(key)){
this[key]=snapshot[key];
}
}
});
}
}
;
;
const ObservableObject_default=ObservableObject;
;
;
;
const EnvironmentValues={
colorScheme:'colorScheme',
locale:'locale',
calendar:'calendar',
timeZone:'timeZone',
accessibilityEnabled:'accessibilityEnabled',
accessibilityReduceMotion:'accessibilityReduceMotion',
accessibilityReduceTransparency:'accessibilityReduceTransparency',
accessibilityDifferentiateWithoutColor:'accessibilityDifferentiateWithoutColor',
accessibilityInvertColors:'accessibilityInvertColors',
layoutDirection:'layoutDirection',
sizeCategory:'sizeCategory',
horizontalSizeClass:'horizontalSizeClass',
verticalSizeClass:'verticalSizeClass',
isEnabled:'isEnabled',
isFocused:'isFocused',
presentationMode:'presentationMode',
dismiss:'dismiss',
editMode:'editMode',
openURL:'openURL'
};
const ColorScheme={
light:'light',
dark:'dark'
};
const LayoutDirection={
leftToRight:'ltr',
rightToLeft:'rtl'
};
const UserInterfaceSizeClass={
compact:'compact',
regular:'regular'
};
const UserInterfaceIdiom={
phone:'phone',
pad:'pad',
mac:'mac',
unspecified:'unspecified'
};
function currentDeviceIdiom(){
if(typeof window==='undefined')return UserInterfaceIdiom.unspecified;
const width=window.innerWidth;
const hasTouch='ontouchstart'in window
||(typeof navigator!=='undefined'&&navigator.maxTouchPoints>0);
if(width<768){
return UserInterfaceIdiom.phone;
}else if(width<1024||(hasTouch&&width<1366)){
return UserInterfaceIdiom.pad;
}else{
return UserInterfaceIdiom.mac;
}
}
function environmentValueKey(key){
return`environment:${String(key)}`;
}
function withEnvironment(values,objects,fn){
const entries=new Map();
for(const[key,value]of values)entries.set(environmentValueKey(key),value);
for(const object of objects){
if(object&&object.constructor)entries.set(object.constructor,object);
}
return runWithContext(entries,fn);
}
class EnvironmentStore{
constructor(){
this._values=new Map();
this._objects=new Map();
this._subscribers=new Map();
this._keyObservers=new Map();
this._defaultsReady=false;
}
_ensureDefaults(){
if(this._defaultsReady)return;
this._defaultsReady=true;
this._initializeDefaults();
}
_observersForKey(key){
let set=this._keyObservers.get(key);
if(!set){
set=new Set();
this._keyObservers.set(key,set);
}
return set;
}
_initializeDefaults(){
const hasWindow=typeof window!=='undefined';
const media=(query)=>(hasWindow?window.matchMedia?.(query):undefined);
const darkQuery=media('(prefers-color-scheme: dark)');
this._values.set(EnvironmentValues.colorScheme,darkQuery?.matches?ColorScheme.dark:ColorScheme.light);
darkQuery?.addEventListener?.('change',(e)=>{
this.set(EnvironmentValues.colorScheme,e.matches?ColorScheme.dark:ColorScheme.light);
});
const language=typeof navigator!=='undefined'?navigator.language:undefined;
this._values.set(EnvironmentValues.locale,language??'en-US');
this._values.set(EnvironmentValues.timeZone,Intl.DateTimeFormat().resolvedOptions().timeZone);
const motionQuery=media('(prefers-reduced-motion: reduce)');
this._values.set(EnvironmentValues.accessibilityReduceMotion,Boolean(motionQuery?.matches));
motionQuery?.addEventListener?.('change',(e)=>{
this.set(EnvironmentValues.accessibilityReduceMotion,e.matches);
});
const dir=(typeof document!=='undefined'&&document.documentElement?.dir)||'ltr';
this._values.set(EnvironmentValues.layoutDirection,dir==='rtl'?LayoutDirection.rightToLeft:LayoutDirection.leftToRight);
this._updateSizeClasses();
if(hasWindow)window.addEventListener?.('resize',()=>this._updateSizeClasses());
this._values.set(EnvironmentValues.openURL,(url)=>{
if(typeof window!=='undefined')window.open(url,'_blank','noopener,noreferrer');
});
}
_updateSizeClasses(){
const width=typeof window!=='undefined'?window.innerWidth:1024;
const height=typeof window!=='undefined'?window.innerHeight:768;
const isLandscape=width>height;
const horizontalClass=width<768
?UserInterfaceSizeClass.compact
:UserInterfaceSizeClass.regular;
const verticalClass=height<480
?UserInterfaceSizeClass.compact
:UserInterfaceSizeClass.regular;
this.set(EnvironmentValues.horizontalSizeClass,horizontalClass);
this.set(EnvironmentValues.verticalSizeClass,verticalClass);
this.set('deviceIdiom',currentDeviceIdiom());
}
get(key){
const scoped=readContext(environmentValueKey(key));
if(scoped.found)return scoped.value;
this._ensureDefaults();
trackObservers(this._observersForKey(key));
return this._values.get(key);
}
set(key,value){
this._ensureDefaults();
const oldValue=this._values.get(key);
this._values.set(key,value);
if(oldValue!==value){
notifyObserversSet(this._observersForKey(key));
try{
this._notifySubscribers(key,value,oldValue);
}catch(e){
console.error('[Environment] subscriber threw:',e);
}
}
}
subscribe(key,callback){
this._ensureDefaults();
if(!this._subscribers.has(key)){
this._subscribers.set(key,new Set());
}
this._subscribers.get(key).add(callback);
return()=>{
this._subscribers.get(key)?.delete(callback);
};
}
_notifySubscribers(key,newValue,oldValue){
this._subscribers.get(key)?.forEach(callback=>{
callback(newValue,oldValue);
});
}
setObject(type,object){
this._objects.set(type,object);
}
object(type){
const scoped=readContext(type);
if(scoped.found)return scoped.value;
return this._objects.get(type)??null;
}
removeObject(type){
this._objects.delete(type);
}
}
const Environment=new EnvironmentStore();
;
function extendViewWithEnvironment(ViewClass){
ViewClass.prototype.environment=function(keyPath,value){
scopeLegacyRender(this).values.set(keyPath,value);
return this;
};
ViewClass.prototype.environmentObject=function(object){
if(object&&object.constructor){
scopeLegacyRender(this).objects.push(object);
}
return this;
};
}
function scopeLegacyRender(view){
if(!view._environmentScope){
const scope={values:new Map(),objects:[]};
const render=view._render;
view._environmentScope=scope;
view._render=function(...args){
return withEnvironment(scope.values,scope.objects,()=>render.apply(this,args));
};
}
return view._environmentScope;
}
const Environment_default=Environment;
;
;
;
;
;
;
;
;
;
;
;
function eachField(nodes,fn){
for(const node of nodes)node.querySelectorAll?.('input:not([type=file]), textarea').forEach(fn);
}
const _mounted=new WeakMap();
function mount(viewFactory,container,options={}){
let dispose;
const previous=_mounted.get(container);
if(previous){
if(DEV_BUILD&&options.adopt)console.warn("SwiftUI-For-Web: mount(host, { mode: 'adopt' }) on a host with a mounted app unmounted that app first.");
const markup=options.adopt&&Array.from(container.childNodes,(node)=>node.cloneNode(true));
eachField(markup||[],(field)=>{
field.defaultValue=field.value;
field.defaultChecked=field.checked;
});
previous();
if(markup)container.replaceChildren?.(...markup);
}
createRoot((d)=>{
dispose=d;
_mounted.set(container,d);
const view=typeof viewFactory==='function'?buildingView(viewFactory):viewFactory;
let element;
if(options.adopt&&typeof container.replaceChildren==='function'){
element=adoptRender(container,view);
}else{
element=render(view);
if(options.replace&&typeof container.replaceChildren==='function'){
if(element)container.replaceChildren(element);
else container.replaceChildren();
}else{
const oldChild=container.firstChild;
if(oldChild)releaseTree(oldChild);
container.textContent='';
if(element)container.appendChild(element);
}
}
onCleanup(()=>{
if(_mounted.get(container)===d)_mounted.delete(container);
if(element&&element.parentNode===container){
container.removeChild(element);
}
if(element)releaseTree(element);
});
});
return dispose;
}
const UNCOMPARED=new Set(['style','id','for','aria-labelledby','aria-describedby','aria-controls','aria-owns','aria-activedescendant']);
const FORM_STATE=new Set(['value','checked','selected']);
const FORM_TAGS=new Set(['input','textarea','select','option']);
function signature(node){
if(!node)return'';
if(node.nodeType===3)return(node.textContent||node.data||'').trim()?`#${(node.textContent??node.data).trim()}`:'';
if(node.nodeType!==1)return'';
const tag=String(node.tagName).toLowerCase();
const form=FORM_TAGS.has(tag);
const attributes=(node.getAttributeNames?.()??[])
.filter((name)=>!UNCOMPARED.has(name)&&!(form&&FORM_STATE.has(name)))
.sort()
.map((name)=>`${name}=${node.getAttribute(name)}`);
if(form){
if(tag==='option')attributes.push(`:selected=${Boolean(node.selected)}`);
else if(node.type==='checkbox'||node.type==='radio')attributes.push(`:checked=${Boolean(node.checked)}`);
else attributes.push(`:value=${node.value??''}`);
}
return`<${tag} ${attributes.join(' ')}>`;
}
function firstDifference(server,client,path='root'){
if(signature(server)!==signature(client))return`${path}: server ${signature(server)||'(none)'} vs client ${signature(client)||'(none)'}`;
const a=Array.from(server?.childNodes||[]).filter((n)=>signature(n));
const b=Array.from(client?.childNodes||[]).filter((n)=>signature(n));
const length=Math.max(a.length,b.length);
for(let i=0;i<length;i++){
const difference=firstDifference(a[i],b[i],`${path} > ${i}`);
if(difference)return difference;
}
return null;
}
function pathTo(container,node){
const path=[];
for(let current=node;current&&current!==container;current=current.parentNode){
const parent=current.parentNode;
if(!parent)return null;
path.unshift(Array.prototype.indexOf.call(parent.children||[],current));
}
return path;
}
function adoptRender(container,view){
const serverCopy=DEV_BUILD?Array.from(container.childNodes||[],(node)=>node.cloneNode(true)):null;
eachField(serverCopy||[],(field)=>{
field.value=field.defaultValue;
field.checked=field.defaultChecked;
});
const active=typeof document!=='undefined'?document.activeElement:null;
const focusPath=active&&active!==container&&container.contains?.(active)?pathTo(container,active):null;
const{element,restore}=hydrate(container,()=>render(view));
if(serverCopy){
const difference=firstDifference({nodeType:0,childNodes:serverCopy},{nodeType:0,childNodes:element?[element]:[]});
if(difference){
console.warn(`SwiftUI-For-Web: mount(host, { mode: 'adopt' }) found client markup that differs from the server markup at ${difference}. Render both from the same state; the differing nodes were created fresh.`);
}
}
if(element&&element.parentNode===container){
for(let node=container.firstChild;node;){
const next=node.nextSibling;
if(node!==element)container.removeChild(node);
node=next;
}
}else if(element){
container.replaceChildren(element);
}else{
container.replaceChildren();
}
if(!restore()&&focusPath)restoreFocus(container,focusPath);
return element;
}
function restoreFocus(container,path){
let node=container;
for(const index of path){
node=node?.children?.[index];
if(!node)return;
}
node.focus?.({preventScroll:true});
}
function installReactiveModifier(element,modifier){
if(!element||!modifier)return;
switch(modifier.type){
case ModifierType.ON_CHANGE:
installOnChange(modifier.value);
break;
case ModifierType.TASK:
installTask(element,modifier.value);
break;
case ModifierType.SEARCHABLE:
installSearchable(element,modifier.value);
break;
case ModifierType.SHEET:
installSheet(element,modifier.value);
break;
case ModifierType.PRESENTATION:
installPresentation(element,modifier.value?.kind,modifier.value);
break;
}
}
function readValue(source){
if(typeof source==='function')return source();
if(source&&typeof source==='object'&&'value'in source)return source.value;
return source;
}
function writeValue(binding,value){
if(binding&&typeof binding==='object'&&'value'in binding){
binding.value=value;
}
}
function installOnChange(value){
const{of,optionsOrAction,action:explicitAction}=value||{};
const options=typeof optionsOrAction==='object'&&optionsOrAction!==null
?optionsOrAction
:{};
const action=typeof optionsOrAction==='function'?optionsOrAction:explicitAction;
if(typeof action!=='function')return;
let isInitialRead=true;
let previousValue;
createEffect(()=>{
const currentValue=readValue(of);
if(isInitialRead){
isInitialRead=false;
previousValue=currentValue;
if(options.initial===true){
untrack(()=>action(currentValue,currentValue));
}
return;
}
if(Object.is(previousValue,currentValue))return;
const oldValue=previousValue;
previousValue=currentValue;
untrack(()=>action(oldValue,currentValue));
});
}
function installTask(element,value){
const{optionsOrAction,action:explicitAction}=value||{};
const options=typeof optionsOrAction==='object'&&optionsOrAction!==null
?optionsOrAction
:{};
const action=typeof optionsOrAction==='function'?optionsOrAction:explicitAction;
if(typeof action!=='function')return;
const owned=Boolean(getOwner());
let controller=null;
let visible=false;
let disposed=false;
const report=(error,signal)=>{
if(!signal.aborted)console.error('task action error:',error);
};
const cancel=()=>{
if(!controller)return;
const running=controller;
controller=null;
running.abort();
};
const start=()=>{
cancel();
const current=new AbortController();
controller=current;
try{
const result=action(current.signal);
if(result&&typeof result.then==='function'){
result.then(undefined,(error)=>report(error,current.signal));
}
}catch(error){
report(error,current.signal);
}
};
const appear=()=>{
if(disposed||visible)return;
visible=true;
start();
onDisappear(element,disappear);
};
const disappear=()=>{
if(!visible)return;
visible=false;
cancel();
if(owned&&!disposed)onAppear(element,appear);
};
onAppear(element,appear);
if(!owned)return;
if('id'in options){
let isInitialRead=true;
let previousID;
createEffect(()=>{
const id=readValue(options.id);
if(isInitialRead){
isInitialRead=false;
previousID=id;
return;
}
if(Object.is(previousID,id))return;
previousID=id;
if(visible)untrack(start);
});
}
onCleanup(()=>{
disposed=true;
visible=false;
cancel();
cancelAppear(element);
});
}
function installSearchable(element,value){
const binding=value?.text;
if(!binding||typeof binding!=='object'||!('value'in binding))return;
const options=value.options||{};
const prompt=String(options.prompt??'Search');
const placement=String(options.placement??'automatic');
const search=document.createElement('div');
search.dataset.view='SearchField';
search.dataset.searchFieldPlacement=placement;
search.classList.add('swiftui-searchable');
search.setAttribute('role','search');
const input=document.createElement('input');
input.type='search';
input.placeholder=prompt;
input.setAttribute('aria-label',String(options.accessibilityLabel??prompt));
input.setAttribute('enterkeyhint','search');
input.autocomplete=options.autocomplete??'off';
input.dataset.view='SearchFieldInput';
input.classList.add('swiftui-searchable-input');
input.style.boxSizing='border-box';
input.style.width='100%';
input.style.minWidth='0';
search.appendChild(input);
const handleInput=(event)=>{
untrack(()=>writeValue(binding,event.target.value));
};
input.addEventListener('input',handleInput);
if(typeof element.insertBefore==='function'){
element.insertBefore(search,element.firstChild||null);
}else{
element.appendChild(search);
}
createEffect(()=>{
const desired=String(readValue(binding)??'');
if(input.value!==desired)input.value=desired;
});
onCleanup(()=>{
input.removeEventListener?.('input',handleInput);
search.remove?.();
});
}
function sheetOptions(value){
const second=value?.optionsOrContent;
if(typeof second==='function'){
return{content:second,onDismiss:null};
}
const options=second&&typeof second==='object'?second:{};
return{
content:typeof value?.content==='function'?value.content:options.content,
onDismiss:typeof options.onDismiss==='function'?options.onDismiss:null
};
}
const presentationStack=[];
let savedScrollStyle=null;
function lockScroll(){
if(presentationStack.length!==1||typeof document==='undefined')return;
const root=document.documentElement;
if(!root?.style)return;
savedScrollStyle=root.style.overflow;
root.style.overflow='hidden';
}
function unlockScroll(){
if(presentationStack.length!==0||savedScrollStyle===null)return;
const root=document.documentElement;
if(root?.style)root.style.overflow=savedScrollStyle;
savedScrollStyle=null;
}
function presentationOptions(kind,value){
if(kind==='sheet'||kind==='fullScreenCover')return sheetOptions(value);
const options=value?.options&&typeof value.options==='object'?value.options:{};
return{
title:value?.title??'',
actions:options.actions,
message:options.message,
titleVisibility:options.titleVisibility??'automatic',
onDismiss:typeof options.onDismiss==='function'?options.onDismiss:null,
};
}
function normalizeActions(actions){
const list=(typeof actions==='function'?actions():actions)??[];
return(Array.isArray(list)?list:[list]).flat().filter(Boolean).map((item)=>{
if(item&&item.type==='Button'&&item.props){
return{label:item.props.label,children:item.children,role:item.props.role??null,action:item.props.action};
}
return{label:item.title??item.label??'',children:[],role:item.role??null,action:item.action};
});
}
function buildMessageContent(kind,options,requestDismiss,titleId,messageId){
return()=>{
const parts=[];
const panel=document.createElement('div');
panel.dataset.view=kind==='alert'?'Alert':'ConfirmationDialog';
panel.classList.add('swiftui-alert-panel');
const showTitle=options.title&&!(kind==='confirmationDialog'&&options.titleVisibility==='hidden');
if(showTitle){
const title=document.createElement('h2');
title.id=titleId;
title.classList.add('swiftui-alert-title');
title.textContent=String(options.title);
parts.push(title);
}
if(options.message){
const message=document.createElement('div');
message.id=messageId;
message.classList.add('swiftui-alert-message');
const content=typeof options.message==='function'?options.message():options.message;
if(typeof content==='string')message.textContent=content;
else if(content)message.appendChild(render(content));
parts.push(message);
}
let actions=normalizeActions(options.actions);
if(actions.length===0)actions=[{label:'OK',children:[],role:'cancel',action:null}];
const row=document.createElement('div');
row.classList.add('swiftui-alert-actions');
for(const spec of actions){
const button=document.createElement('button');
button.type='button';
button.classList.add('swiftui-alert-action');
if(spec.role)button.dataset.role=spec.role;
if(typeof spec.label==='string'&&spec.label)button.textContent=spec.label;
else if(spec.label)button.appendChild(render(spec.label));
for(const child of spec.children||[])button.appendChild(render(child));
button.addEventListener('click',()=>{
requestDismiss();
if(typeof spec.action==='function')untrack(spec.action);
});
row.appendChild(button);
}
parts.push(row);
for(const part of parts)panel.appendChild(part);
return{element:panel,hasTitle:Boolean(showTitle),cancel:actions.find((spec)=>spec.role==='cancel')??null};
};
}
function installPresentation(element,kind,value){
const binding=value?.isPresented;
const options=presentationOptions(kind,value);
const isMessage=kind==='alert'||kind==='confirmationDialog';
if(!binding||typeof binding!=='object'||!('value'in binding))return;
if(!isMessage&&typeof options.content!=='function')return;
let dialog=null;
let host=null;
let contentDispose=null;
let wasPresented=false;
let focusBeforePresentation=null;
let cancelAction=null;
const requestDismiss=()=>{
untrack(()=>writeValue(binding,false));
};
const dismissElement=()=>{
if(contentDispose){
contentDispose();
contentDispose=null;
}
if(host){
teardownDelegation(host);
host=null;
}
if(dialog){
const oldDialog=dialog;
dialog=null;
const index=presentationStack.indexOf(oldDialog);
if(index!==-1)presentationStack.splice(index,1);
if(oldDialog.open&&typeof oldDialog.close==='function')oldDialog.close();
oldDialog.remove?.();
unlockScroll();
}
};
const present=()=>{
focusBeforePresentation=document.activeElement;
dialog=document.createElement('dialog');
const view={sheet:'Sheet',fullScreenCover:'FullScreenCover',alert:'Alert',confirmationDialog:'ConfirmationDialog'}[kind];
dialog.dataset.view=view;
dialog.classList.add('swiftui-sheet');
if(kind==='fullScreenCover')dialog.classList.add('swiftui-full-screen-cover');
if(isMessage)dialog.classList.add('swiftui-alert');
dialog.setAttribute('role',kind==='alert'?'alertdialog':'dialog');
dialog.setAttribute('aria-modal','true');
host=document.createElement('div');
host.dataset.view=`${view}Content`;
host.classList.add('swiftui-sheet-content');
dialog.appendChild(host);
dialog.addEventListener('cancel',(event)=>{
event.preventDefault();
requestDismiss();
if(cancelAction&&typeof cancelAction.action==='function')untrack(cancelAction.action);
});
dialog.addEventListener('click',(event)=>{
if(event.target!==dialog||kind==='alert')return;
requestDismiss();
if(cancelAction&&typeof cancelAction.action==='function')untrack(cancelAction.action);
});
document.body.appendChild(dialog);
presentationStack.push(dialog);
lockScroll();
initDelegation(host);
const environment=new Map([[EnvironmentValues.dismiss,requestDismiss]]);
if(isMessage){
const titleId=nextElementId('swiftui-alert-title');
const messageId=nextElementId('swiftui-alert-message');
const built=buildMessageContent(kind,options,requestDismiss,titleId,messageId)();
cancelAction=built.cancel;
host.appendChild(built.element);
if(built.hasTitle)dialog.setAttribute('aria-labelledby',titleId);
else if(options.title)dialog.setAttribute('aria-label',String(options.title));
if(options.message)dialog.setAttribute('aria-describedby',messageId);
}else{
contentDispose=withEnvironment(environment,[],()=>mount(()=>options.content(),host));
}
if(typeof dialog.showModal==='function')dialog.showModal();
else dialog.setAttribute('open','');
queueMicrotask(()=>{
const focusTarget=dialog?.querySelector?.(
'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
);
(focusTarget||dialog)?.focus?.({preventScroll:true});
});
};
createEffect(()=>{
const isPresented=Boolean(readValue(binding));
if(isPresented&&!wasPresented){
withoutHydration(present);
}else if(!isPresented&&wasPresented){
dismissElement();
if(focusBeforePresentation?.isConnected){
focusBeforePresentation.focus?.({preventScroll:true});
}
focusBeforePresentation=null;
cancelAction=null;
if(options.onDismiss)untrack(options.onDismiss);
}
wasPresented=isPresented;
});
onCleanup(()=>{
dismissElement();
wasPresented=false;
focusBeforePresentation=null;
});
}
function installSheet(element,value){
installPresentation(element,'sheet',value);
}
const SignalRenderer_default={mount};
;
const isInfinite=(value)=>value===Infinity||value==='infinity'||value==='.infinity';
const cssLength=(value)=>(typeof value==='number'?`${value}px`:value);
let stackAxis=null;
function withStackAxis(axis,fn){
const previous=stackAxis;
stackAxis=axis;
try{
return fn();
}finally{
stackAxis=previous;
}
}
function currentStackAxis(){
return stackAxis;
}
function applyFrame(element,value){
const style=element.style;
style.boxSizing='border-box';
if(value.width!==undefined)style.width=cssLength(value.width);
if(value.height!==undefined)style.height=cssLength(value.height);
if(value.minWidth!==undefined)style.minWidth=cssLength(value.minWidth);
if(value.minHeight!==undefined)style.minHeight=cssLength(value.minHeight);
if(value.maxWidth!==undefined){
if(isInfinite(value.maxWidth)){
style.maxWidth='none';
fill(style,'horizontal',value.width===undefined);
}else{
style.maxWidth=cssLength(value.maxWidth);
}
}
if(value.maxHeight!==undefined){
if(isInfinite(value.maxHeight)){
style.maxHeight='none';
fill(style,'vertical',value.height===undefined);
}else{
style.maxHeight=cssLength(value.maxHeight);
}
}
if(value.alignment!==undefined&&value.alignment!==null)applyFrameAlignment(style,value.alignment);
}
function applyFrameAlignment(style,alignment){
const name=String(alignment).toLowerCase();
const vertical=name.includes('top')?'flex-start':name.includes('bottom')?'flex-end':'center';
const horizontal=name.includes('leading')||name.includes('left')
?'flex-start'
:name.includes('trailing')||name.includes('right')?'flex-end':'center';
if(style.display==='grid'){
style.alignItems=vertical==='flex-start'?'start':vertical==='flex-end'?'end':'center';
style.justifyItems=horizontal==='flex-start'?'start':horizontal==='flex-end'?'end':'center';
return;
}
if(!style.display||style.display.startsWith('inline')||style.display==='block'){
style.display='flex';
}
if(style.flexDirection==='column'){
style.justifyContent=vertical;
style.alignItems=horizontal;
}else{
style.justifyContent=horizontal;
style.alignItems=vertical;
}
style.textAlign=horizontal==='flex-start'?'start':horizontal==='flex-end'?'end':'center';
}
function fill(style,axis,sizeIsFree){
if(stackAxis===axis){
style.flexGrow='1';
style.flexBasis='0';
if(axis==='horizontal')style.minWidth||='0';
else style.minHeight||='0';
}else if(stackAxis){
style.alignSelf='stretch';
}else if(sizeIsFree){
if(axis==='horizontal')style.width='100%';
else style.height='100%';
}
}
;
;
;
;
;
class State{
constructor(initialValue){
this._value=initialValue;
this._subscribers=new Set();
this._binding=null;
this._notificationScheduled=false;
this._observers=new Set();
}
get value(){
trackObservers(this._observers);
if(DEV_BUILD&&isBuildingView()&&!isTracking()&&!isUntracked())warnUntrackedRead();
return this._value;
}
set value(newValue){
if(this._value!==newValue){
this._value=newValue;
this._scheduleNotification();
notifyObserversSet(this._observers);
}
}
get wrappedValue(){
trackObservers(this._observers);
return this._value;
}
set wrappedValue(newValue){
this.value=newValue;
}
get binding(){
if(!this._binding){
this._binding=new Binding(
()=>this.value,
(newValue)=>{this.value=newValue;}
);
}
return this._binding;
}
get projectedValue(){
return this.binding;
}
subscribe(callback){
this._subscribers.add(callback);
return()=>this._subscribers.delete(callback);
}
_scheduleNotification(){
if(this._notificationScheduled)return;
this._notificationScheduled=true;
if(!this._boundNotify){
this._boundNotify=()=>{
this._notificationScheduled=false;
this._notifySubscribers();
};
}
scheduleWork(this._boundNotify,DefaultLane);
}
_notifySubscribers(){
for(const callback of this._subscribers){
try{
callback(this._value);
}catch(error){
console.error('State subscriber error:',error);
}
}
}
update(updater){
this.value=updater(this._value);
}
}
;
const State_default=State;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
const SIGNAL_STYLE_MODIFIERS=new Set([
ModifierType.PADDING,
ModifierType.FRAME,
ModifierType.FOREGROUND_COLOR,
ModifierType.BACKGROUND,
ModifierType.FONT,
ModifierType.OPACITY,
ModifierType.CORNER_RADIUS,
ModifierType.SHADOW,
ModifierType.ACCESSIBILITY_LABEL,
ModifierType.ACCESSIBILITY_VALUE,
ModifierType.ACCESSIBILITY_HINT,
]);
function isSignalValue(value){
return value instanceof State||value instanceof Binding;
}
const viewRenderers=new Map();
function registerRenderer(type,renderer){
viewRenderers.set(type,renderer);
}
function render(descriptor){
return isHydrating()?hydrationFrame(()=>renderNode(descriptor)):renderNode(descriptor);
}
function renderNode(descriptor){
if(descriptor==null){
return document.createComment('empty');
}
if(isLegacyView(descriptor)){
return withStackAxis(null,()=>descriptor._render());
}
if(!isDescriptor(descriptor)){
if(typeof descriptor==='string'||typeof descriptor==='number'){
const textNode=acquireElement('span');
textNode.textContent=String(descriptor);
return textNode;
}
console.warn('Renderer: Invalid descriptor',descriptor);
return document.createComment('invalid');
}
const renderer=viewRenderers.get(descriptor.type);
if(!renderer){
console.warn(`Renderer: No renderer registered for type "${descriptor.type}"`);
return renderUnknown(descriptor);
}
let values=null;
let objects=null;
for(let i=0;i<descriptor.modifiers.length;i++){
const modifier=descriptor.modifiers[i];
if(modifier.type!==ModifierType.ENVIRONMENT)continue;
values??=new Map();
objects??=[];
for(const[key,value]of modifier.value.values)values.set(key,value);
objects.push(...modifier.value.objects);
}
if(values){
return withEnvironment(values,objects,()=>renderDescriptorBody(descriptor,renderer));
}
return renderDescriptorBody(descriptor,renderer);
}
const AXIS_TRANSPARENT=new Set(['Spacer','ForEach','Group']);
function describeRenderError(error,descriptor,modifier){
if(error&&error.swiftuiView)return error;
const what=modifier?`${descriptor.type}.${modifier.type}()`:descriptor.type;
const site=DEV_BUILD?userFrame(descriptor._source):'';
const message=`SwiftUI-For-Web: ${what} failed to render: ${error?.message??error}`
+(site?`\n    created at ${site}`:'');
const described=new Error(message,{cause:error});
described.swiftuiView=descriptor.type;
return described;
}
function renderDescriptorBody(descriptor,renderer){
let element;
try{
element=AXIS_TRANSPARENT.has(descriptor.type)
?renderer(descriptor.props,descriptor.children)
:withStackAxis(null,()=>renderer(descriptor.props,descriptor.children));
}catch(error){
throw describeRenderError(error,descriptor,null);
}
let outer=element;
if(descriptor.modifiers.length>0){
try{
outer=applyModifiers(element,descriptor.modifiers);
}catch(error){
throw describeRenderError(error,descriptor,error?.swiftuiModifier??null);
}
}
bindReactive(element,descriptor);
if(element&&!element.hasAttribute?.('data-view')&&element.dataset&&!element.dataset.view){
element.dataset.view=descriptor.type;
}
element._descriptor=descriptor;
return outer;
}
function applyViewModifiers(element,modifiers,type){
const list=modifiers.filter((modifier)=>modifier&&(modifier.type||typeof modifier.apply==='function'));
const outer=applyModifiers(element,list);
bindReactive(element,{type,props:{},modifiers:list});
return outer;
}
function bindReactive(element,descriptor){
const thunk=descriptor.props&&descriptor.props.contentThunk;
const hasThunk=descriptor.type==='Text'&&typeof thunk==='function';
const hasReactiveModifier=descriptor.modifiers.some(isReactiveModifier);
if(!hasThunk&&!hasReactiveModifier)return;
if(!getOwner()){
if(hasThunk){
element.textContent=String(untrack(thunk)??'');
restoreAccessibilityNodes(element);
}
let needsOwner=hasThunk;
for(let i=0;i<descriptor.modifiers.length;i++){
const modifier=descriptor.modifiers[i];
if(modifier.type===ModifierType.TASK){
installReactiveModifier(element,modifier);
if(taskHasID(modifier))needsOwner=true;
}else if(isReactiveModifier(modifier))needsOwner=true;
}
if(needsOwner)warnUnownedRender(descriptor.type);
return;
}
if(hasThunk){
createEffect(()=>{
element.textContent=String(thunk()??'');
restoreAccessibilityNodes(element);
});
}
for(let i=0;i<descriptor.modifiers.length;i++){
installReactiveModifier(element,descriptor.modifiers[i]);
}
}
function isReactiveModifier(modifier){
return modifier.type===ModifierType.ON_CHANGE
||modifier.type===ModifierType.TASK
||modifier.type===ModifierType.SEARCHABLE
||modifier.type===ModifierType.SHEET
||modifier.type===ModifierType.PRESENTATION;
}
function taskHasID(modifier){
const options=modifier?.value?.optionsOrAction;
return typeof options==='object'&&options!==null&&'id'in options;
}
let warnedUnownedRender=false;
function warnUnownedRender(type){
if(warnedUnownedRender)return;
warnedUnownedRender=true;
console.warn(
`SwiftUI-For-Web: ${type} with reactive content was rendered outside a `+
'reactive owner, so it will not update. Render it during mount, or '+
'through createOwnedSlot when re-rendering later.'
);
}
function renderChildren(children){
const fragment=document.createDocumentFragment();
for(let i=0;i<children.length;i++){
const child=children[i];
if(child!=null){
fragment.appendChild(render(child));
}
}
return fragment;
}
function renderUnknown(descriptor){
const element=acquireElement('div');
if(descriptor.children.length>0){
element.appendChild(renderChildren(descriptor.children));
}
return element;
}
const LAYER_CATEGORY={
[ModifierType.PADDING]:'padding',
[ModifierType.BACKGROUND]:'background',
[ModifierType.FRAME]:'frame',
[ModifierType.BORDER]:'border',
[ModifierType.CORNER_RADIUS]:'clip',
[ModifierType.CLIP_SHAPE]:'clip',
[ModifierType.OPACITY]:'opacity',
[ModifierType.SHADOW]:'shadow',
[ModifierType.CONTENT_SHAPE]:'clip',
[ModifierType.MASK]:'mask',
};
const WRAPS_AFTER={
[ModifierType.PADDING]:new Set(['padding','background','frame','border','clip','shadow','mask']),
[ModifierType.BACKGROUND]:new Set(['background','clip','opacity','mask']),
[ModifierType.FRAME]:new Set(['frame','background','border','clip','shadow','mask']),
[ModifierType.BORDER]:new Set(['border','clip','mask']),
[ModifierType.CORNER_RADIUS]:new Set(['clip']),
[ModifierType.CLIP_SHAPE]:new Set(['clip']),
[ModifierType.OPACITY]:new Set(['opacity']),
[ModifierType.SHADOW]:new Set(['shadow','mask']),
[ModifierType.CONTENT_SHAPE]:new Set(['clip']),
[ModifierType.MASK]:new Set(['mask']),
};
const PLACEMENT_PROPERTIES=['flexGrow','flexShrink','flexBasis','alignSelf','justifySelf','gridArea','order'];
function wrapInLayer(inner){
const layer=document.createElement('div');
layer.dataset.modifierLayer='';
const display=inner.style.display||'';
const inline=inner.tagName==='SPAN'||display.startsWith('inline');
layer.style.display=inline?'inline-flex':'flex';
layer.style.flexDirection='column';
for(const property of PLACEMENT_PROPERTIES){
if(inner.style[property]){
layer.style[property]=inner.style[property];
inner.style[property]='';
}
}
inner.style.flexGrow='1';
if(inner.style.width==='100%')layer.style.width='100%';
if(inner.style.height==='100%')layer.style.height='100%';
layer.appendChild(inner);
return layer;
}
function applyModifiers(element,modifiers){
let layer=element;
let categories=null;
for(let i=0;i<modifiers.length;i++){
const modifier=modifiers[i];
const category=LAYER_CATEGORY[modifier.type];
if(category){
const wrapsAfter=WRAPS_AFTER[modifier.type];
if(categories&&[...categories].some((existing)=>wrapsAfter.has(existing))){
layer=wrapInLayer(layer);
categories=null;
}
(categories??=new Set()).add(category);
}
try{
if(SIGNAL_STYLE_MODIFIERS.has(modifier.type)&&isSignalValue(modifier.value)){
applySignalModifier(layer,modifier);
}else{
applyModifier(layer,modifier);
}
}catch(error){
if(error&&typeof error==='object'&&!error.swiftuiModifier&&Object.isExtensible(error)){
error.swiftuiModifier=modifier;
}
throw error;
}
}
return layer;
}
function applySignalModifier(element,modifier){
const source=modifier.value;
if(!getOwner()){
applyModifier(element,{...modifier,value:untrack(()=>source.value)});
warnUnownedRender(`.${modifier.type}`);
return;
}
let previous=null;
const axis=currentStackAxis();
createEffect(()=>{
const value=source.value;
if(previous)restoreWrites(element,previous);
previous=recordWrites(element,(target)=>{
withStackAxis(axis,()=>applyModifier(target,{...modifier,value}));
});
});
}
function recordWrites(element,apply){
const styles=new Map();
const attributes=new Map();
const style=new Proxy(element.style,{
set(target,property,value){
if(typeof property==='string'&&!styles.has(property)){
styles.set(property,target[property]);
}
target[property]=value;
return true;
},
});
const rememberAttribute=(name)=>{
if(!attributes.has(name)){
const current=element.getAttribute(name);
attributes.set(name,current===undefined?null:current);
}
};
const target=new Proxy(element,{
get(object,property){
if(property==='style')return style;
if(property==='setAttribute'){
return(name,value)=>{rememberAttribute(name);object.setAttribute(name,value);};
}
if(property==='removeAttribute'){
return(name)=>{rememberAttribute(name);object.removeAttribute(name);};
}
const value=Reflect.get(object,property,object);
return typeof value==='function'?value.bind(object):value;
},
set(object,property,value){
object[property]=value;
return true;
},
});
apply(target);
return{styles,attributes};
}
function restoreWrites(element,{styles,attributes}){
for(const[property,value]of styles){
element.style[property]=value??'';
}
for(const[name,value]of attributes){
if(value===null)element.removeAttribute(name);
else element.setAttribute(name,value);
}
}
function applyModifier(element,modifier){
const{type,value}=modifier;
switch(type){
case ModifierType.PADDING:
applyPadding(element,value);
break;
case ModifierType.FRAME:
applyFrame(element,value);
break;
case ModifierType.FOREGROUND_COLOR:
applyForegroundColor(element,value);
break;
case ModifierType.BACKGROUND:
applyBackground(element,value);
break;
case ModifierType.FONT:
applyFont(element,value);
break;
case ModifierType.OPACITY:
element.style.opacity=String(value);
break;
case ModifierType.CORNER_RADIUS:
element.style.borderRadius=`${value}px`;
break;
case ModifierType.BORDER:
applyBorder(element,value);
break;
case ModifierType.SHADOW:
applyShadow(element,value);
break;
case ModifierType.ON_TAP:
element.style.cursor='pointer';
delegateEvent(element,'click',function onTapGesture(event){
if(gestureAllowed(element,'tap'))value.call(this,event);
});
break;
case ModifierType.ON_APPEAR:
onAppear(element,value);
if(getOwner())onCleanup(()=>cancelAppear(element));
break;
case ModifierType.ON_DISAPPEAR:
onDisappear(element,value);
break;
case ModifierType.ACCESSIBILITY_LABEL:
applyAccessibilityLabel(element,accessibilityText(value));
break;
case ModifierType.ACCESSIBILITY_VALUE:
applyAccessibilityValue(element,accessibilityText(value));
break;
case ModifierType.ACCESSIBILITY_HINT:
applyAccessibilityHint(element,accessibilityText(value));
break;
case ModifierType.ACCESSIBILITY_IDENTIFIER:
element.setAttribute('data-accessibility-identifier',accessibilityText(value));
break;
case ModifierType.ON_CHANGE:
case ModifierType.TASK:
case ModifierType.SEARCHABLE:
case ModifierType.SHEET:
case ModifierType.PRESENTATION:
break;
case ModifierType.CLIP_SHAPE:
applyClipShape(element,value);
break;
case ModifierType.NAVIGATION_TITLE:
applyNavigationTitle(element,value);
break;
case ModifierType.COLOR_EFFECT:
case ModifierType.DISTORTION_EFFECT:
case ModifierType.LAYER_EFFECT:
applyShaderEffect(element,value,type);
break;
case ModifierType.ANIMATION:
case ModifierType.TRANSITION:
case ModifierType.MATCHED_GEOMETRY:
case ModifierType.GESTURE:
ownElementResource(element,value.apply(element));
break;
case ModifierType.MASK:
applyMask(element,value);
break;
case ModifierType.CONTENT_SHAPE:
applyContentShape(element,value);
break;
case ModifierType.CUSTOM:
if(typeof value==='function'){
value(element);
}else if(value&&typeof value.apply==='function'){
value.apply(element);
}
break;
default:
if(modifier&&typeof modifier.apply==='function'){
modifier.apply(element);
}
}
}
const titleStack=[];
let baseTitle=null;
let titleCheckQueued=false;
function topTitleEntry(){
let top=null;
for(const entry of titleStack){
const element=entry.element;
if(!element?.isConnected||typeof element.compareDocumentPosition!=='function')continue;
if(!top||(top.element.compareDocumentPosition(element)&4))top=entry;
}
return top??titleStack[titleStack.length-1]??null;
}
function showTopTitle(){
const top=topTitleEntry();
document.title=top?top.text:(baseTitle??'');
if(!top)baseTitle=null;
}
function queueTitleCheck(){
if(titleCheckQueued)return;
titleCheckQueued=true;
queueMicrotask(()=>{
titleCheckQueued=false;
if(!titleStack.length)return;
showTopTitle();
for(const entry of titleStack)watchTitleAttach(entry);
});
}
function watchTitleAttach(entry){
const element=entry.element;
if(entry.onAttach||!element||element.isConnected!==false)return;
if(typeof MutationObserver!=='function')return;
entry.onAttach=()=>{
entry.onAttach=null;
if(titleStack.includes(entry))showTopTitle();
};
onAppear(element,entry.onAttach);
}
function applyNavigationTitle(element,value){
if(typeof document==='undefined')return;
const owner=getOwner();
if(!owner){
document.title=String(isSignalValue(value)?untrack(()=>value.value):(value??''));
return;
}
if(titleStack.length===0)baseTitle=document.title;
const entry={text:'',element,onAttach:null};
titleStack.push(entry);
if(isSignalValue(value)){
createEffect(()=>{
entry.text=String(value.value??'');
if(titleStack.includes(entry))showTopTitle();
});
}else{
entry.text=String(value??'');
showTopTitle();
}
queueTitleCheck();
onCleanup(()=>{
const index=titleStack.indexOf(entry);
if(index!==-1)titleStack.splice(index,1);
if(entry.onAttach){
cancelAppear(element,entry.onAttach);
entry.onAttach=null;
}
showTopTitle();
});
}
function accessibilityText(value){
if(value&&value.props){
if(value.props.content!=null)return String(value.props.content);
if(typeof value.props.contentThunk==='function'){
return String(untrack(value.props.contentThunk)??'');
}
}
return String(value??'');
}
function applyPadding(element,value){
if(typeof value==='number'){
element.style.padding=`${value}px`;
}else if(typeof value==='object'){
if(value.horizontal!==undefined){
element.style.paddingLeft=`${value.horizontal}px`;
element.style.paddingRight=`${value.horizontal}px`;
}
if(value.vertical!==undefined){
element.style.paddingTop=`${value.vertical}px`;
element.style.paddingBottom=`${value.vertical}px`;
}
if(value.top!==undefined)element.style.paddingTop=`${value.top}px`;
if(value.right!==undefined)element.style.paddingRight=`${value.right}px`;
if(value.bottom!==undefined)element.style.paddingBottom=`${value.bottom}px`;
if(value.left!==undefined)element.style.paddingLeft=`${value.left}px`;
}
}
function applyForegroundColor(element,value){
if(value&&typeof value.rgba==='function'){
element.style.color=value.rgba();
}else if(typeof value==='string'){
element.style.color=value;
}
}
function applyBackground(element,value){
if(value&&typeof value.rgba==='function'){
element.style.backgroundColor=value.rgba();
}else if(typeof value==='string'){
element.style.backgroundColor=value;
}
}
function applyFont(element,value){
if(value&&typeof value.css==='function'){
const styles=value.css();
Object.assign(element.style,styles);
}
}
function applyBorder(element,value){
const{color,width=1}=value;
const colorValue=color&&typeof color.rgba==='function'?color.rgba():color;
element.style.border=`${width}px solid ${colorValue}`;
}
function applyShadow(element,value){
const{color='rgba(0,0,0,0.2)',radius=4,x=0,y=2}=value;
const colorValue=color&&typeof color.rgba==='function'?color.rgba():color;
element.style.boxShadow=`${x}px ${y}px ${radius}px ${colorValue}`;
}
function ownElementResource(element,dispose){
if(typeof dispose!=='function')return;
let done=false;
const once=()=>{
if(done)return;
done=true;
dispose();
};
onRelease(element,once);
if(getOwner())onCleanup(once);
}
function shapeName(value){
return String(typeof value==='string'?value:value?.type??'').toLowerCase();
}
function cornerRadiusOf(value){
const radius=value?.props?.cornerRadius??value?.cornerRadius;
return typeof radius==='number'?radius:10;
}
function shapeClipPath(value){
switch(shapeName(value)){
case'circle':return'circle(50%)';
case'ellipse':return'ellipse(50% 50%)';
case'capsule':return'inset(0 round 9999px)';
case'roundedrectangle':return`inset(0 round ${cornerRadiusOf(value)}px)`;
case'rectangle':return'inset(0)';
default:return null;
}
}
function applyMask(element,{shape,alignment}){
const clipPath=shapeClipPath(shape);
if(clipPath){
element.style.clipPath=clipPath;
return;
}
const gradient=shape&&typeof shape.css==='function'?shape.css():null;
if(typeof gradient==='string'&&gradient){
element.style.maskImage=gradient;
element.style.webkitMaskImage=gradient;
const position=String(alignment??'center').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
.replace('leading','left').replace('trailing','right');
element.style.maskPosition=position;
element.style.maskRepeat='no-repeat';
}
}
function applyContentShape(element,{shape}){
element.style.pointerEvents='auto';
const name=shapeName(shape);
if(name&&name!=='rectangle')applyClipShape(element,shape);
}
function applyClipShape(element,value){
const radius={circle:'50%',ellipse:'50%',capsule:'9999px',rectangle:'0',roundedrectangle:`${cornerRadiusOf(value)}px`}[shapeName(value)];
if(radius)element.style.borderRadius=radius;
element.style.overflow='hidden';
}
const _mountedShaderFilters=new Set();
let _shaderDefsRoot=null;
function getShaderDefsRoot(){
if(_shaderDefsRoot&&_shaderDefsRoot.ownerDocument)return _shaderDefsRoot;
if(typeof document==='undefined'||!document.head)return null;
const SVG_NS='http://www.w3.org/2000/svg';
const svg=document.createElementNS(SVG_NS,'svg');
svg.setAttribute('aria-hidden','true');
svg.style.position='absolute';
svg.style.width='0';
svg.style.height='0';
svg.style.overflow='hidden';
svg.style.pointerEvents='none';
const defs=document.createElementNS(SVG_NS,'defs');
svg.appendChild(defs);
document.head.appendChild(svg);
_shaderDefsRoot=defs;
return defs;
}
function applyShaderToElement(element,shader){
if(!shader||!shader.id||typeof shader._populate!=='function')return;
if(!_mountedShaderFilters.has(shader.id))withoutHydration(()=>{
const defs=getShaderDefsRoot();
if(defs){
const SVG_NS='http://www.w3.org/2000/svg';
const filter=defs.ownerDocument.createElementNS(SVG_NS,'filter');
filter.setAttribute('id',shader.id);
filter.setAttribute('x','-20%');
filter.setAttribute('y','-20%');
filter.setAttribute('width','140%');
filter.setAttribute('height','140%');
filter.setAttribute('color-interpolation-filters','sRGB');
shader._populate(filter);
defs.appendChild(filter);
_mountedShaderFilters.add(shader.id);
}
});
const existing=element.style.filter||'';
const ref=`url(#${shader.id})`;
const applied=existing.split(`#${shader.id}`).slice(1).some((rest)=>/^["')]/.test(rest));
element.style.filter=applied?existing:(existing?`${existing} ${ref}`:ref);
}
function applyShaderEffect(element,value,modifierType){
const shader=value&&value.shader?value.shader:value;
const isEnabled=value&&value.isEnabled!==undefined?value.isEnabled:true;
if(!shader||!isEnabled)return;
const expected={
[ModifierType.COLOR_EFFECT]:'color',
[ModifierType.DISTORTION_EFFECT]:'distortion',
[ModifierType.LAYER_EFFECT]:'layer'
}[modifierType];
if(expected&&shader.kind&&shader.kind!==expected){
console.warn(`Shader '${shader.name}' is kind '${shader.kind}' but was passed to .${expected}Effect()`);
}
applyShaderToElement(element,shader);
}
const TEXT_HEADING_TAGS=new Set(['h1','h2','h3','h4','h5','h6']);
function renderText(props){
const tag=TEXT_HEADING_TAGS.has(props.headingLevel)?props.headingLevel:'span';
const element=acquireElement(tag);
element.textContent=String(props.content??'');
if(tag!=='span'){
element.style.fontSize='inherit';
element.style.fontWeight='inherit';
element.style.margin='0';
element.style.display='inline';
}
if(props.fontWeight){
element.style.fontWeight=getFontWeightValue(props.fontWeight);
}
if(props.isItalic){
element.style.fontStyle='italic';
}
const decorations=[];
if(props.isUnderline)decorations.push('underline');
if(props.isStrikethrough)decorations.push('line-through');
if(decorations.length>0){
element.style.textDecoration=decorations.join(' ');
if(props.underlineColor||props.strikethroughColor){
const color=props.underlineColor||props.strikethroughColor;
const colorValue=color&&typeof color.rgba==='function'?color.rgba():color;
element.style.textDecorationColor=colorValue;
}
}
if(props.textAlignment){
const alignMap={leading:'left',center:'center',trailing:'right'};
element.style.textAlign=alignMap[props.textAlignment]||props.textAlignment;
element.style.display='block';
}
if(props.lineLimit!=null){
element.style.display='-webkit-box';
element.style.webkitLineClamp=String(props.lineLimit);
element.style.webkitBoxOrient='vertical';
element.style.overflow='hidden';
}
if(props.kerning!=null){
element.style.letterSpacing=`${props.kerning}px`;
}
if(props.lineSpacing!=null){
element.style.lineHeight=`${1.5+props.lineSpacing/16}`;
}
if(props.monospacedDigit){
element.style.fontVariantNumeric='tabular-nums';
}
if(props.baselineOffset!=null){
element.style.verticalAlign=`${props.baselineOffset}px`;
}
return element;
}
registerRenderer('Text',renderText);
function getFontWeightValue(weight){
const weights={
ultraLight:'100',
thin:'200',
light:'300',
regular:'400',
medium:'500',
semibold:'600',
bold:'700',
heavy:'800',
black:'900'
};
return weights[weight]||weight;
}
const stackTemplates=new WeakMap();
function isPlainText(child){
if(!isDescriptor(child)||child.type!=='Text'||child.modifiers.length)return false;
const props=child.props;
return(typeof props.content==='string'||typeof props.contentThunk==='function')
&&Object.keys(props).length===1;
}
function stackShell(axis,alignment,gap){
const element=acquireElement('div');
element.style.display='flex';
element.style.flexDirection=axis==='horizontal'?'row':'column';
element.style.alignItems=alignment;
element.style.gap=gap;
return element;
}
function renderStack(axis,props,children){
const alignment=alignmentToCSS(props.alignment,axis==='horizontal'?'vertical':'horizontal');
const gap=String(props.spacing??8)+'px';
if(!document.defaultView||isHydrating()||!getOwner()||children.length<2
||children.length>32||viewRenderers.get('Text')!==renderText||!children.every(isPlainText)){
const element=stackShell(axis,alignment,gap);
element.appendChild(withStackAxis(axis,()=>renderChildren(children)));
return element;
}
let shapes=stackTemplates.get(document);
if(!shapes)stackTemplates.set(document,shapes={});
let shape=shapes[axis];
if(!shape||shape.count!==children.length||shape.alignment!==alignment||shape.gap!==gap){
const shell=stackShell(axis,alignment,gap);
shell.dataset.view=axis==='horizontal'?'HStack':'VStack';
for(let i=0;i<children.length;i++){
const span=acquireElement('span');
span.dataset.view='Text';
shell.appendChild(span);
}
shape=shapes[axis]={count:children.length,alignment,gap,shell};
}
const element=shape.shell.cloneNode(true);
withStackAxis(axis,()=>{
let span=element.firstElementChild;
for(const child of children){
if(child.props.contentThunk)bindReactive(span,child);
else span.textContent=child.props.content;
span._descriptor=child;
span=span.nextElementSibling;
}
});
return element;
}
registerRenderer('VStack',(props,children)=>renderStack('vertical',props,children));
registerRenderer('HStack',(props,children)=>renderStack('horizontal',props,children));
registerRenderer('ZStack',(props,children)=>{
const element=acquireElement('div');
element.style.display='grid';
element.style.gridTemplate='1fr / 1fr';
for(let i=0;i<children.length;i++){
const child=children[i];
if(child!=null){
const childEl=withStackAxis(null,()=>render(child));
childEl.style.gridArea='1 / 1';
if(childEl.style.display==='contents'){
childEl.style.display='grid';
childEl.style.gridTemplate='1fr / 1fr';
childEl.style.justifySelf='stretch';
childEl.style.alignSelf='stretch';
childEl.dataset.zstackLayer='';
for(const row of Array.from(childEl.children||[])){
row.style.gridArea='1 / 1';
applyZStackAlignment(row,props.alignment);
}
applyZStackItemsAlignment(childEl,props.alignment);
}else{
applyZStackAlignment(childEl,props.alignment);
}
element.appendChild(childEl);
}
}
return element;
});
registerRenderer('Spacer',(props)=>{
const element=acquireElement('div');
element.style.flexGrow='1';
element.style.flexShrink='1';
element.style.flexBasis='0';
element.style.alignSelf='stretch';
if(props.minLength!=null){
const axis=currentStackAxis();
if(axis!=='vertical')element.style.minWidth=`${props.minLength}px`;
if(axis!=='horizontal')element.style.minHeight=`${props.minLength}px`;
}
return element;
});
registerRenderer('Divider',()=>{
const element=acquireElement('hr');
element.style.border='none';
element.style.borderTop='1px solid rgba(60, 60, 67, 0.3)';
element.style.margin='0';
element.style.width='100%';
return element;
});
registerRenderer('Button',(props,children)=>{
const element=acquireElement('button');
element.style.cursor='pointer';
element.style.border='none';
element.style.background='transparent';
element.style.padding='0';
element.style.font='inherit';
if(children.length>0){
element.appendChild(renderChildren(children));
}else if(props.label){
element.textContent=props.label;
}
if(props.isDisabled){
element.disabled=true;
element.style.opacity='0.5';
element.style.cursor='not-allowed';
}
applyButtonStyle(element,props.buttonStyle);
if(props.action&&!props.isDisabled){
delegateEvent(element,'click',(event)=>{
event.preventDefault();
props.action();
});
}
return element;
});
function applyButtonStyle(element,style){
switch(style){
case'bordered':
element.style.padding='8px 16px';
element.style.border='1px solid currentColor';
element.style.borderRadius='8px';
element.style.background='transparent';
break;
case'borderedProminent':
element.style.padding='8px 16px';
element.style.borderRadius='8px';
element.style.background='rgba(0, 122, 255, 1)';
element.style.color='white';
break;
case'borderless':
element.style.padding='8px 16px';
element.style.background='transparent';
break;
case'plain':
break;
case'default':
default:
element.style.color='rgba(0, 122, 255, 1)';
break;
}
}
registerRenderer('ForEach',(props,children)=>{
const fragment=document.createDocumentFragment();
for(let i=0;i<children.length;i++){
const child=children[i];
if(child!=null){
fragment.appendChild(render(child));
}
}
const element=acquireElement('div');
element.style.display='contents';
element.appendChild(fragment);
return element;
});
function removeNode(node){
if(!node)return;
const release=()=>{
if(node.parentNode)node.parentNode.removeChild(node);
releaseTree(node);
};
if(!removeWithTransition(node,release))release();
}
registerRenderer('Show',(props)=>{
const{when,then:thenView,else:elseView}=props;
const wrapper=document.createElement('div');
wrapper.style.display='contents';
let currentNode=null;
let currentDispose=null;
let lastBranch=null;
createEffect(()=>{
const truthy=!!when();
const branch=truthy?'then':'else';
if(branch===lastBranch)return;
lastBranch=branch;
if(currentDispose){currentDispose();currentDispose=null;}
removeNode(currentNode);
currentNode=null;
const view=truthy?thenView:elseView;
if(view!=null){
createRoot((d)=>{
currentDispose=d;
currentNode=untrack(()=>render(view));
if(currentNode)wrapper.appendChild(currentNode);
});
}
});
onCleanup(()=>{
if(currentDispose)currentDispose();
});
return wrapper;
});
function stationaryRows(entries,pinned,end){
const tails=[];
const previous=new Int32Array(end);
for(let i=0;i<end;i++){
const index=entries[i].index;
if(index<0)continue;
if(pinned>=0&&(i<pinned)!==(index<entries[pinned].index))continue;
let lo=0,hi=tails.length;
while(lo<hi){
const mid=(lo+hi)>>>1;
if(entries[tails[mid]].index<index)lo=mid+1;
else hi=mid;
}
previous[i]=lo?tails[lo-1]:-1;
tails[lo]=i;
}
const stable=new Set();
for(let i=tails[tails.length-1];i>=0;i=previous[i])stable.add(i);
return stable;
}
registerRenderer('For',(props)=>{
const wrapper=document.createElement('div');
wrapper.style.display='contents';
return renderKeyedRows(wrapper,props);
});
function renderKeyedRows(wrapper,props){
const{each,render:renderRow,keyFn}=props;
let rows=new Map();
createEffect(()=>{
const items=each()||[];
const incoming=new Map();
const initial=rows.size===0;
const batch=typeof wrapper.replaceChildren==='function'&&!isHydrating();
const fragment=initial&&batch&&items.length>1?document.createDocumentFragment():null;
const next=[];
let retained=0;
let lastIndex=-1;
let reordered=false;
try{
for(let i=0;i<items.length;i++){
const item=items[i];
const key=keyFn(item,i);
if(incoming.has(key)){
console.warn('[For] duplicate key:',key,'— behavior undefined');
continue;
}
let entry=rows.get(key);
if(entry&&entry.item!==item){
entry.dispose();
if(entry.node&&entry.node.parentNode){
entry.node.parentNode.removeChild(entry.node);
}
if(entry.node)releaseTree(entry.node);
rows.delete(key);
entry=null;
}
if(!entry){
entry={node:null,dispose:null,item,index:-1};
incoming.set(key,entry);
createRoot((dispose)=>{
entry.dispose=dispose;
entry.node=untrack(()=>render(renderRow(item,i)));
});
}else{
incoming.set(key,entry);
}
if(initial){
entry.index=i;
if(entry.node)(fragment||wrapper).appendChild(entry.node);
continue;
}
if(entry.index>=0){
retained++;
if(entry.index<lastIndex)reordered=true;
lastIndex=entry.index;
}
next.push(entry);
}
}catch(error){
for(const[key,entry]of incoming){
if(rows.get(key)===entry)continue;
entry.dispose();
entry.node?.remove();
releaseTree(entry.node);
}
throw error;
}
if(initial){
rows=incoming;
if(fragment)wrapper.appendChild(fragment);
return;
}
const previous=rows;
rows=incoming;
const removed=previous.size-retained;
let clear=batch&&!retained&&removed>1&&wrapper.childNodes.length===removed;
if(clear){
for(const entry of previous.values()){
if(entry.node?.parentNode!==wrapper||hasRemovalTransition(entry.node)){
clear=false;
break;
}
}
}
if(clear){
for(const entry of previous.values())entry.dispose();
wrapper.textContent='';
for(const entry of previous.values())releaseTree(entry.node);
}else if(removed){
for(const[key,entry]of previous){
if(!incoming.has(key)){
entry.dispose();
removeNode(entry.node);
}
}
}
let end=next.length;
if(batch&&end>1&&next[end-1].index<0&&next[end-2].index<0){
const suffix=document.createDocumentFragment();
while(end&&next[end-1].index<0)end--;
for(let i=end;i<next.length;i++){
next[i].index=i;
suffix.appendChild(next[i].node);
}
wrapper.appendChild(suffix);
if(!end)return;
}
const canMove=typeof wrapper.moveBefore==='function';
let stable=null;
if(reordered){
const active=!canMove&&wrapper.getRootNode?.().activeElement;
const pinned=active&&wrapper.contains(active)
?next.findIndex(entry=>entry.index>=0&&entry.node?.contains(active))
:-1;
stable=stationaryRows(next,pinned,end);
}
let anchor=next[end]?.node??null;
for(let i=end-1;i>=0;i--){
const entry=next[i];
if(!entry.node)continue;
if(entry.index<0){
wrapper.insertBefore(entry.node,anchor);
}else if(stable&&!stable.has(i)){
if(canMove)wrapper.moveBefore(entry.node,anchor);
else wrapper.insertBefore(entry.node,anchor);
}
entry.index=i;
anchor=entry.node;
}
});
onCleanup(()=>{
for(const[,entry]of rows)entry.dispose();
rows.clear();
});
return wrapper;
}
function alignmentToCSS(alignment,direction){
if(!alignment)return'center';
const alignmentStr=typeof alignment==='string'?alignment:alignment.toString?.()||'center';
switch(alignmentStr.toLowerCase()){
case'leading':
case'top':
case'topleft':
case'topleading':
return'flex-start';
case'trailing':
case'bottom':
case'bottomright':
case'bottomtrailing':
return'flex-end';
case'center':
default:
return'center';
}
}
function applyZStackItemsAlignment(element,alignment){
const probe={style:{}};
applyZStackAlignment(probe,alignment);
element.style.justifyItems=probe.style.justifySelf;
element.style.alignItems=probe.style.alignSelf;
}
function applyZStackAlignment(element,alignment){
if(!alignment){
element.style.justifySelf='center';
element.style.alignSelf='center';
return;
}
const alignmentStr=typeof alignment==='string'?alignment:alignment.toString?.()||'center';
const lower=alignmentStr.toLowerCase();
if(lower.includes('top')){
element.style.alignSelf='start';
}else if(lower.includes('bottom')){
element.style.alignSelf='end';
}else{
element.style.alignSelf='center';
}
if(lower.includes('leading')||lower.includes('left')){
element.style.justifySelf='start';
}else if(lower.includes('trailing')||lower.includes('right')){
element.style.justifySelf='end';
}else{
element.style.justifySelf='center';
}
}
const Renderer_default={
render,
renderChildren,
applyModifiers,
registerRenderer
};
;
;
;
;
;
let warned=false;
class View{
constructor(){
this._modifiers=[];
this._element=null;
this._explicitId=null;
if(DEV_BUILD&&!warned&&this.constructor!==View&&!this.constructor.builtIn){
warned=true;
console.warn(`SwiftUI-For-Web: ${this.constructor.name} extends the deprecated View class; write it as a function that returns views (#48).`);
}
}
id(identifier){
this._explicitId=String(identifier);
return this;
}
body(){
return this;
}
modifier(modifier){
this._modifiers.push(modifier);
return this;
}
tabItem(builder){
this._tabItem=builder;
return this;
}
_applyModifiers(element){
return applyViewModifiers(element,this._modifiers,this.constructor.name);
}
_render(){
const content=this.body();
if(content!==this&&!Array.isArray(content))return render(content);
const el=document.createElement('div');
if(content===this)el.dataset.view=this.constructor.name;
else for(const child of content)if(child)el.appendChild(render(child));
return this._applyModifiers(el);
}
getElement(){
return(this._element??=this._render());
}
rerender(){
const old=this._element;
this._element=this._render();
old?.parentNode?.replaceChild(this._element,old);
return this._element;
}
}
const probe=chainable(createDescriptor('View'));
for(const name of Object.keys(probe)){
if(typeof probe[name]!=='function'||name in View.prototype||name.startsWith('environment'))continue;
View.prototype[name]=function(...args){
const{modifiers}=probe[name](...args);
if(modifiers.length)this._modifiers.push(modifiers[0]);
return this;
};
}
const View_default=View;
;
;
;
extendViewWithEnvironment(View);
;
;
;
;
;
const _owners=new WeakMap();
class AppInstance{
constructor(content,options){
this._content=content;
this._options=options||{};
this._rootElement=null;
this._mountedView=null;
this._debugMode=false;
this._renderCount=0;
this._signalDispose=null;
}
debug(){
this._debugMode=true;
return this;
}
mount(selector,options={}){
if(typeof selector==='string'){
this._rootElement=document.querySelector(selector);
}else if(selector instanceof HTMLElement){
this._rootElement=selector;
}
if(!this._rootElement){
console.error(`SwiftUI-For-Web: Could not find element "${selector}"`);
return this;
}
initDelegation(this._rootElement);
const adopt=options.mode==='adopt';
const replace=adopt||options.mode==='replace';
if(replace)this._holdSize(this._rootElement);
else this._rootElement.textContent='';
this._signalDispose=mount(
()=>(this._mountedView=this._createView()),
this._rootElement,
{replace,adopt},
);
this._renderCount++;
if(this._debugMode)console.log(`[App] Mount #${this._renderCount}`);
this._rootElement.dataset.swiftuiMounted='true';
_owners.set(this._rootElement,this);
return this;
}
_holdSize(host){
const rect=host.getBoundingClientRect?.();
if(!rect||(!rect.width&&!rect.height))return;
const previousMinHeight=host.style.minHeight;
host.style.minHeight=`${rect.height}px`;
const release=()=>{
host.style.minHeight=previousMinHeight;
};
if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(release));
else release();
}
_createView(){
const content=this._content;
if(typeof content==='function'){
if(content.prototype instanceof View){
return new content();
}
const result=content();
if(result instanceof View||isDescriptor(result)){
return result;
}
return result;
}
if(content instanceof View||isDescriptor(content)){
return content;
}
console.error('SwiftUI-For-Web: Invalid content provided to App');
return null;
}
unmount(){
if(this._rootElement){
const owner=_owners.get(this._rootElement)===this;
if(owner)teardownDelegation(this._rootElement);
if(this._signalDispose){
this._signalDispose();
this._signalDispose=null;
}
if(owner){
_owners.delete(this._rootElement);
delete this._rootElement.dataset.swiftuiMounted;
}
this._mountedView=null;
}
return this;
}
refresh(){
if(this._debugMode){
console.warn('[App] refresh() is a no-op on the signals engine — state writes auto-propagate via tracked effects.');
}
return this;
}
get view(){
return this._mountedView;
}
get element(){
return this._rootElement;
}
get renderCount(){
return this._renderCount;
}
getStats(){
return{
renderCount:this._renderCount,
engine:'signals',
debugMode:this._debugMode,
};
}
}
function App(content,options){
return new AppInstance(content,options);
}
;
const App_default=App;
;
;
function For(each,render,keyFn){
if(typeof each!=='function'){
throw new Error('For: `each` must be a function returning an array');
}
if(typeof render!=='function'){
throw new Error('For: `render` must be a function');
}
return createDescriptor('For',{
each,
render,
keyFn:keyFn||((item,i)=>(item&&typeof item==='object'&&'id'in item)?item.id:i),
});
}
const For_default=For;
;
;
;
;
;
;
function chainable$1(descriptor){
return chainable(descriptor);
}
function isReactiveData(data){
return typeof data==='function'||data instanceof State||data instanceof Binding;
}
function toArray(value){
if(Array.isArray(value))return value;
if(value&&typeof value==='object'&&'start'in value&&'end'in value){
return Array.from({length:value.end-value.start},(_,i)=>value.start+i);
}
return[];
}
class Range{
constructor(start,end){
this.start=start;
this.end=end;
}
toArray(){
return Array.from({length:this.end-this.start},(_,i)=>this.start+i);
}
}
function ForEach(data,optionsOrContent,contentFn){
let idKey=null;
let builderFn=contentFn;
if(typeof optionsOrContent==='function'){
builderFn=optionsOrContent;
}else if(optionsOrContent&&typeof optionsOrContent==='object'&&!Array.isArray(optionsOrContent)){
idKey=optionsOrContent.id||null;
}
if(!builderFn){
throw new Error('ForEach requires a content function');
}
if(isReactiveData(data)){
const each=typeof data==='function'?()=>toArray(data()):()=>toArray(data.value);
const keyFn=typeof idKey==='function'
?(item)=>idKey(item)
:idKey
?(item)=>item[idKey]
:undefined;
return chainable$1(For(each,(item,index)=>builderFn(item,index),keyFn));
}
let actualData=data;
if(data&&typeof data==='object'&&'start'in data&&'end'in data){
actualData=Array.from(
{length:data.end-data.start},
(_,i)=>data.start+i
);
}
if(!Array.isArray(actualData)){
actualData=[];
}
const children=actualData.map((item,index)=>{
const child=builderFn(item,index);
if(child==null)return null;
let key;
if(idKey){
if(typeof idKey==='function'){
key=idKey(item);
}else{
key=item[idKey];
}
}else{
key=index;
}
return child.id?child.id(key):setKey(child,key);
}).filter(c=>c!=null);
return chainable$1(createDescriptor('ForEach',{idKey},children));
}
const ForEach_default=ForEach;
;
;
;
;
;
;
;
;
;
;
;
;
;
export{App,ForEach,State,createEffect as effect,acquireElement,delegateEvent,registerRenderer,renderKeyedRows,createDescriptor,getAnimationStyles};
