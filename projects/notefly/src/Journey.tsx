import {useLanguage, LanguageButton, message, type Message} from './Language'
import {useEffect, useMemo, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, FileUp, Headphones, Lightbulb, Music2, Piano as MidiIcon, Play, RotateCcw, Square, Trophy, X} from 'lucide-react'
import {modes} from './Adventure'
import {useCrew, Portrait, CrewPicker} from './Crew'
import {Star} from './icons'
import {perform,silence,strike,fanfare} from './earAudio'
import {useMidi} from './midi'
import {Phrase,Piano} from './SheetMusic'
import {importSong,library} from './files'
import {NoteError,KeyJudge,lessons,lessonNames,pianoLabel,readKeys,splitScore,spell,type Chord,type Song} from './score'
import './journey.css'

function preview(groups:Chord[],tick:(i:number)=>void,stop:()=>void){
  if(!groups.length)return
  const cues=groups.flatMap((group,i)=>group.map(midi=>({index:i,side:0 as const,midi,duration:.56,at:.04+i*.64})))
  void perform(cues,'piano',c=>{if(c)tick(c.index)},stop).catch(stop)
}

function Editor({initial,close,play}:{initial:Song,close:()=>void,play:(song:Song)=>void}){
  const {t,en}=useLanguage()
  const [song,edit]=useState(initial)
  const [page,select]=useState(0)
  const [error,setError]=useState<{index:number,issue:unknown}>()
  const issueText=(err:unknown)=>err instanceof NoteError?(en?err.english:err.message):t((err as Error).message)
  const [playing,setPlaying]=useState(false)
  const sheet=song.pages[page]
  function stop(){silence();setPlaying(false)}
  function jump(i:number){stop();setError(undefined);select(i)}
  let count=0
  let invalid=''
  try {count=sheet.text.trim()==='-' ? 0 : readKeys(sheet.text).length}catch(e){invalid=issueText(e)}
  function start(){
    stop()
    for (let i=0;i<song.pages.length;i++){
      try{
        if(song.pages[i].text.trim()!=='-' && !readKeys(song.pages[i].text).length)throw Error('本页未读出音符，请补录或输入 - 跳过本页。')
      } catch(e){select(i);setError({index:i,issue:e});return}
    }
    const cleaned=song
    if(!splitScore(cleaned).length){setError({index:page,issue:Error('至少需要一组音符。')});return}
    play(cleaned)
  }
  function update(text:string){
    stop();setError(undefined)
    edit({...song,pages:song.pages.map((p,i)=>i===page?{...p,text}:p)})
  }
  return <div className="score-editor">
    <div className="book-bar">
      <button className="mini" onClick={()=>{stop();close()}}><ArrowLeft/>{t('返回')}</button>
      <h2>{t('校对乐谱')}</h2>
      <button className="mini yellow" onClick={start}>{t('生成关卡')}<ArrowRight/></button>
    </div>
    <div className="page-turn">
      <button aria-label={t('上一页')} disabled={!page} onClick={()=>jump(page-1)}><ArrowLeft/></button>
      <b>{t('第 {0} / {1} 页',page+1,song.pages.length)}</b>
      <button aria-label={t('下一页')} disabled={page===song.pages.length-1} onClick={()=>jump(page+1)}><ArrowRight/></button>
    </div>
    <div className="edit-grid">
      {sheet.source&&<div className="source-page"><img alt={t('原谱第 {0} 页',page+1)} src={sheet.source}/></div>}
      <div className="edit-text">
        <label htmlFor="page-notes">{t('本页音符 · {0} 组',count)}</label>
        {song.length===0&&<small>{t('每个非空行生成一关。可以在任一组音符后换行，划分乐句。')}</small>}
        <textarea id="page-notes" spellCheck={false} value={sheet.text} onChange={e=>update(e.target.value)}
          placeholder={t('例如 C4 E4 G4 C4+E4+G4')}/>
        <small>{t('空格分开先后弹的音，用 + 连接同时弹的音。例 C4+E4+G4 D4 F#4 Bb3。输入 - 跳过封面或空白页。')}</small>
        <p className="caution">{t('自动识别适用于清晰、水平的印刷五线谱。请逐页核对谱号、和弦与升降号。按书写顺序练习音高，休止、时值与反复记号不自动还原。生成后在本机保留最近一份乐谱。')}</p>
        <div className="edit-options">
          <button className="mini" disabled={!count||!!invalid} onClick={()=>{if(playing)stop();else{setPlaying(true);preview(readKeys(sheet.text),()=>{},stop)}}}>{playing?<Square/>:<Headphones/>}{playing?t('停止'):t('试听本页')}</button>
          <label>{t('分关')} <select aria-label={t('分关方式')} value={song.length} onChange={e=>edit({...song,length:Number(e.target.value)})}><option value={0}>{t('每行一句')}</option>{[4,6,8,12,16].map(n=><option key={n} value={n}>{n} {t('组')}</option>)}</select></label>
        </div>
        <div className="edit-warning" role="status">{error?t('第 {0} 页 · {1}',error.index+1,issueText(error.issue)):(sheet.text.trim()==='-'?t('将跳过本页'):invalid||(!count?t('未识别到音符，请对照原谱补录。'):''))}</div>
      </div>
    </div>
  </div>
}
const progressKey='notefly.song.progress.'
function loadProgress(type:string):number[]{
  try{return JSON.parse(localStorage.getItem(progressKey+type)||'[]')}catch{return []}
}
function storeProgress(type:string,progress:number[]){
  try{localStorage.setItem(progressKey+type,JSON.stringify(progress))}catch{ /* Private storage */ }
}
export function Journey({change}:{change:(tab:number)=>void}){
  const {t,en}=useLanguage()
  const {crew}=useCrew()
  const [saved,setSaved]=useState<Song>()
  const [custom,setCustom]=useState(false)
  const [editor,setEditor]=useState<Song>()
  const [loading,setLoading]=useState<Message>('')
  const [warning,setWarning]=useState('')
  const [stage,setStage]=useState(0)
  const [cursor,setCursor]=useState(0)
  const [tapped,setTapped]=useState<number[]>([])
  const [held,setHeld]=useState<number[]>([])
  const [hints,setHints]=useState(false)
  const [info,setInfo]=useState<Message>('')
  const [errors,setErrors]=useState(0)
  const [completed,setCompleted]=useState(()=>loadProgress('built'))
  const [playing,setPlaying]=useState<number|null>(null)
  const [overlay,setOverlay]=useState<'map'|'page'|'result'|'crew'|null>(null)
  const input=useRef<HTMLInputElement>(null)
  const judge=useRef(new KeyJudge())
  const request=useRef(0)
  const song=custom&&saved?saved:lessons
  const levels=useMemo(()=>splitScore(song),[song])
  const current=levels[stage]
  const groups=current.notes
  const target=groups[cursor]
  const last=stage===levels.length-1
  const sheet=song.pages[current.page]
  const midi=useMidi(k=>press(k,true),k=>press(k,false),resetKeys)
  function resetKeys(){judge.current.clear();setTapped([]);setHeld([])}
  function halt(){silence();setPlaying(null)}
  function move(to:number){
    halt()
    resetKeys()
    setStage(to);setCursor(0);setErrors(0);setInfo('')
    setOverlay(null)
  }
  function useBook(isCustom:boolean){
    setCustom(isCustom)
    const finished=loadProgress(isCustom?'user':'built')
    setCompleted(finished)
    const book=isCustom&&saved?saved:lessons
    const next=splitScore(book).findIndex((_,i)=>!finished.includes(i))
    move(Math.max(0,next))
  }
  function proceed(){
    setTapped([])
    if(cursor+1<groups.length){setInfo('答对了！');setCursor(i=>i+1);return}
    const progress=[...new Set([...completed,stage])]
    setCompleted(progress)
    storeProgress(custom?'user':'built',progress)
    setOverlay('result')
    fanfare('win')
    setInfo('')
  }
  function press(k:number,down:boolean){
    if(editor||overlay||playing!==null||loading)return
    const state=judge.current.input(k,down,target)
    setHeld([...judge.current.held])
    if(down)setTapped([])
    if(state==='match')proceed()
    if(state==='wrong'){
      setErrors(n=>n+1)
      setInfo(message('键位不对 · {0}，松开后再试',pianoLabel(k)))
    }
    if(state==='release-first')setInfo('先松开上一组的琴键')
    if(state==='part')setInfo('继续按住，补齐和弦')
  }
  function tap(k:number){
    if(playing!==null||overlay)return
    strike([k])
    if(!target.includes(k)){
      setErrors(e=>e+1)
      setInfo(message('这是 {0}，再试一次',pianoLabel(k)))
      setTapped([])
      return
    }
    const next=[...new Set([...tapped,k])]
    if(next.length===target.length){proceed();return}
    setTapped(next);setInfo(message('已选 {0} / {1} 个音',next.length,target.length))
  }
  function demo(){
    if(playing!==null){halt();return}
    resetKeys()
    setPlaying(0)
    preview(groups,setPlaying,halt)
  }
  useEffect(()=>{
    let active=true
    library().then(book=>{if(active&&book)setSaved(book)}).catch(()=>{})
    function blur(){if(document.hidden){halt();resetKeys()}}
    document.addEventListener('visibilitychange',blur)
    return ()=>{active=false;request.current++;silence();document.removeEventListener('visibilitychange',blur)}
  },[])
  async function importFile(files:File[]){
    if(!files.length)return
    halt()
    setOverlay(null)
    const token=++request.current
    setWarning('')
    setLoading('正在打开乐谱…')
    try{
      const extracted=await importSong(files,s=>{if(request.current===token)setLoading(s)})
      if(request.current===token)setEditor(extracted)
    }catch(e){
      if(request.current===token)setWarning('无法打开乐谱，请使用无密码的 PDF、PNG 或 JPG。')
      console.warn(e)
    }finally{if(request.current===token)setLoading('')}
  }
  function install(next:Song){
    if(next===saved){setEditor(undefined);return}
    setEditor(undefined)
    setSaved(next)
    storeProgress('user',[])
    setCompleted([])
    setCustom(true)
    move(0)
    void library(next).catch(()=>setWarning('本机存储空间不足，乐谱仅在本次打开时可用。'))
  }
  function show(window:'page'|'map'|'crew'){halt();resetKeys();setOverlay(window)}
  useEffect(()=>{
    if(!info) return
    const clear=window.setTimeout(()=>setInfo(''),1600)
    return ()=>clearTimeout(clear)
  },[info,cursor])
  const header=custom?song.title:t(lessonNames[stage])
  const status=playing!==null?t('正在示范 · 第 {0} 组',playing+1):t(info)||(target.length>1?t('和弦 · MIDI 同时按下，屏幕可逐个点选'):t('按黄色区域的音符弹奏'))
  const bookFinished=completed.length===levels.length
  const nextStage=last?levels.findIndex((_,i)=>!completed.includes(i)):stage+1
  return <main className="adventure journey">
    <div className="meadow" aria-hidden="true"/>
    <header className="ear-header">
      <h1 aria-label={t('NoteFly 音符飞行家')}><img src="/note.svg" alt=""/><span>Note<em>Fly</em></span></h1>
      <div className="mode-switch" role="group" aria-label={t('游戏模式')}>
        {modes.map(({icon:Icon,label},i)=><button key={label} aria-pressed={i===2} disabled={!!loading} onClick={()=>{if(i!==2)change(i)}}><Icon/>{t(label)}</button>)}
      </div>
      <nav><LanguageButton/><button className="control import" disabled={!!loading} onClick={()=>input.current?.click()}><FileUp/>{t('导入乐谱')}</button></nav>
    </header>
    <input hidden type="file" ref={input} accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*" multiple onChange={e=>{void importFile(Array.from(e.target.files||[]));e.target.value=''}}/>
    <section className="music-desk">
      {editor?<Editor initial={editor} close={()=>setEditor(undefined)} play={install}/>:
        loading?<div className="reading-files"><BookOpen/>{t(loading)}</div>:<>
        <div className="book-bar">
          <button className="mini yellow" aria-label={t('选关')} onClick={()=>show('map')}><BookOpen/>{t('第 {0} / {1} 关',stage+1,levels.length)}<ChevronDown/></button>
          <h2 className="song-heading"><button aria-label={t('更换领队')} title={t('更换领队')} aria-haspopup="dialog" onClick={()=>show('crew')}>
            <Portrait pilot={crew[0]} happy={playing!==null||info==='答对了！'}/></button><span>{header}</span></h2>
          <button className={'mini midi'+(midi.enabled?' connected':'')} aria-label={t('MIDI 键盘')} disabled={midi.pending} aria-pressed={midi.enabled} onClick={()=>{void midi.toggle()}}><MidiIcon/>{midi.enabled?t('断开 MIDI'):t('连接 MIDI')}</button>
        </div>
        {midi.status&&<p className="device-info" role="status">{midi.status}</p>}
        {warning&&<p className="device-info warning">{t(warning)}<button aria-label={t('关闭提示')} onClick={()=>setWarning('')}><X size={16}/></button></p>}
        <div className="lesson-actions">
          <button onClick={demo}>{playing!==null?<Square/>:<Play/>}{playing!==null?t('停止'):t('整句示范')}</button>
          <button onClick={()=>{halt();strike(target)}}><Headphones/>{t('听当前音')}</button>
          <button aria-pressed={hints} onClick={()=>setHints(!hints)}><Lightbulb/>{t('提示')}</button>
          {custom&&<button onClick={()=>show('page')}><Music2/>{t('原谱')} {current.page+1}</button>}
          <button aria-label={t('重来')} onClick={()=>move(stage)}><RotateCcw/></button>
        </div>
        <Phrase groups={groups} focus={playing??cursor} hints={hints} done={cursor}/>
        <div className={'lesson-state'+(info==='答对了！'?' note-ok':typeof info!=='string'&&info.key.includes('再试')?' note-retry':'')}>
          <span><Star/>{cursor} / {groups.length}</span>
          <b aria-live="polite">{status}</b>
          <span>{hints?spell(target):en&&target.length===1?'1 note':t('{0} 音',target.length)}</span>
        </div>
        <Piano groups={groups} target={target} hints={hints} down={playing!==null?groups[playing]:[...held,...tapped]} hit={tap}/>
        <div className="book-footer">
          {custom?<><span>{t('第 {0} / {1} 页 · 已完成 {2} 关',current.page+1,song.pages.length,completed.length)}</span>
            <button onClick={()=>{halt();setEditor(song)}}>{t('校对乐谱')}</button></>:<>
            <span>{t('支持五线谱图片和多页 PDF')}</span>
            {saved&&<button onClick={()=>useBook(true)}>{t('继续我的乐谱')}</button>}
          </>}
        </div>
      </>}
    </section>
    {overlay==='crew'?<CrewPicker initial={0} close={()=>setOverlay(null)}/>:overlay&&<SheetPanel close={()=>{if(overlay==='result')move(stage);else setOverlay(null)}}>
      {overlay==='map'?<>
        <h2><BookOpen/>{t('乐谱关卡')}</h2>
        <div className="choices">
          <button aria-pressed={!custom} onClick={()=>useBook(false)}>{t('内置乐句')}</button>
          {saved&&<button aria-pressed={custom} onClick={()=>useBook(true)}>{t('我的乐谱')}</button>}
        </div>
        <p>{custom?song.title:t(song.title)} {t('· 完成 {0} / {1} 关',completed.length,levels.length)}</p>
        <div className="scroll">
          {levels.map((part,i)=><button className="island" key={i} aria-pressed={stage===i} onClick={()=>move(i)}>
            <b>{i+1}</b><span>{custom?t('第 {0} 页',part.page+1):t(lessonNames[i])}<small>{part.notes.length} {t('组音符')}</small></span>
            {completed.includes(i)&&<Check color="#209b73"/>}</button>)}
        </div>
        <button className="action primary" onClick={()=>input.current?.click()}><FileUp size={19}/>{t('导入图片或 PDF')}</button>
      </>:overlay==='page'?<>
        <h2>{t('原谱 · 第 {0} 页',current.page+1)}</h2>
        <div className="scroll"><img className="page-view" src={sheet.source} alt={t('当前页原谱')}/></div>
        <button className="action primary" onClick={()=>setOverlay(null)}>{t('继续练习')}</button>
      </>:<>
        <div className="book-win"><Portrait pilot={crew[0]} happy/></div>
        <h2 className="result-title"><Trophy fill="#ffc927"/>{bookFinished?t('全部通关！'):t('第 {0} 关完成！',stage+1)}</h2>
        <p className="summary">{t('完成 {0} 组 · 纠正 {1} 次 · 总进度 {2} / {3}',groups.length,errors,completed.length,levels.length)}</p>
        <button className="action primary" onClick={()=>move(nextStage<0?0:nextStage)}>{!last?t('下一关'):bookFinished?t('从头再弹'):t('继续未完成的关卡')}<ArrowRight size={19}/></button>
        <button className="action" onClick={()=>move(stage)}>{t('再练本关')}</button>
      </>}
    </SheetPanel>}
  </main>
}
function SheetPanel({children,close}:{children:React.ReactNode,close:()=>void}){
  const {t}=useLanguage()
  const el=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const node=el.current!;node.showModal();return ()=>node.close()},[])
  return <dialog ref={el} className="sheet-popup" onCancel={e=>{e.preventDefault();close()}}>
    <div className="sheet"><button className="close" aria-label={t('关闭')} onClick={close}><X/></button>{children}</div>
  </dialog>
}
