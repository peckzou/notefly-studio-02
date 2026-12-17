import {createContext, useContext, useLayoutEffect, useState, type ReactNode} from 'react'
import {Globe} from 'lucide-react'
import {english} from './english'

// Store a message with its values when the UI may change languages mid-operation.
export const message=(key:string,...args:(number|string)[])=>({key,args})
export type Message = string | ReturnType<typeof message>
const translate=(en:boolean)=>(text:Message,...values:(number|string)[])=>{
  const {key,args}=typeof text==='string'?{key:text,args:values}:text
  const template=en?english[key]??key:key
  return args.length?template.replace(/\{(\d+)\}/g,(_,i)=>String(args[+i])):template
}
const languageKey='notefly.language'
const Language=createContext({en:false,t:translate(false),toggle:()=>{}})
export const useLanguage=()=>useContext(Language)
export function LanguageProvider({children}:{children:ReactNode}){
  const [en,setEnglish]=useState(()=>{
    try{return localStorage.getItem(languageKey)==='en'}catch{return false}
  })
  useLayoutEffect(()=>{
    document.documentElement.lang=en?'en':'zh-CN'
    document.title=en?'NoteFly · Ear training & sight reading':'NoteFly 音符飞行家 · 听音与乐谱闯关'
    try{localStorage.setItem(languageKey,en?'en':'zh')}catch{ /* Session only */ }
  },[en])
  return <Language.Provider value={{en,t:translate(en),toggle:()=>setEnglish(v=>!v)}}>{children}</Language.Provider>
}
export function LanguageButton(){
  const {en,toggle}=useLanguage()
  const title=en?'切换为中文':'Switch to English'
  return <button className="control language" lang={en?'zh-CN':'en'} aria-label={title} title={title} onClick={toggle}>
    <Globe/>{en?'中文':'EN'}
  </button>
}
