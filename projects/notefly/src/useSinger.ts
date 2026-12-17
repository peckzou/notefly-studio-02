import { useEffect, useRef, useState } from 'react'
import { detect, Hold, type Observation } from './pitch'

type Status = 'off'|'pending'|'on'
type Input = {ctx:AudioContext, stream:MediaStream, analyser:AnalyserNode}
export function useSinger(armed:boolean, target:number, exact:boolean, judge:(right:boolean, midi:number)=>void) {
  const audio = useRef<Input|null>(null)
  const token = useRef(0)
  const handler = useRef(judge)
  const [status,setStatus] = useState<Status>('off')
  const [error,setError] = useState('')
  const [view, setView] = useState<{note:Observation|null, progress:number}>({note:null,progress:0})
  useEffect(()=>{handler.current=judge})
  function stop() {
    token.current++
    const data=audio.current
    audio.current=null
    if(data) {
      data.stream.getTracks().forEach(t=>t.stop())
      void data.ctx.close().catch(()=>{})
    }
    setStatus('off')
    setView({note:null,progress:0})
  }
  async function start() {
    stop()
    setError('')
    if(!navigator.mediaDevices?.getUserMedia || !window.AudioContext){
      setError('请用支持麦克风的浏览器打开 HTTPS 网页。')
      return
    }
    const id=token.current
    let ctx:AudioContext|undefined
    let stream:MediaStream|undefined
    setStatus('pending')
    try {
      ctx=new AudioContext()
      if(ctx.state!=='running') await ctx.resume()
      if(token.current!==id){void ctx.close();return}
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
      if(token.current!==id) {stream.getTracks().forEach(t=>t.stop());void ctx.close();return}
      const analyser=ctx.createAnalyser()
      analyser.fftSize=ctx.sampleRate>56000 ? 4096 : 2048
      ctx.createMediaStreamSource(stream).connect(analyser)
      audio.current={ctx,stream,analyser}
      stream.getAudioTracks()[0]?.addEventListener('ended',()=>{
        if(token.current===id){stop();setError('麦克风已断开，请重新连接。')}
      })
      setStatus('on')
    } catch (e) {
      void ctx?.close().catch(()=>{})
      stream?.getTracks().forEach(t=>t.stop())
      if(token.current!==id)return
      setStatus('off')
      const denied = e instanceof DOMException && e.name==='NotAllowedError'
      setError(denied ? '请允许浏览器使用麦克风，再试一次。' : '麦克风不可用，请检查设备后重试。')
    }
  }
  useEffect(()=>()=>stop(),[])
  useEffect(()=>{
    const input=audio.current
    if(!armed || status!=='on' || !input){
      setView({note:null,progress:0})
      return
    }
    const {ctx,analyser}=input
    const samples=new Float32Array(analyser.fftSize)
    const scratch=new Float32Array(analyser.fftSize/2)
    const hold=new Hold()
    // Discard the end of the reference note before opening the scoring window.
    const after=performance.now()+260
    const timer=window.setInterval(()=>{
      if(performance.now()<after)return
      analyser.getFloatTimeDomainData(samples)
      const note=detect(samples,ctx.sampleRate,scratch)
      const {progress,verdict}=hold.update(note,performance.now(),target,exact)
      setView({note,progress})
      if(verdict!==undefined && note){
        clearInterval(timer)
        handler.current(verdict,note.midi)
      }
    },35)
    return ()=>clearInterval(timer)
  },[armed,status,target,exact])
  return {start,stop,status,view,error,clearError:()=>setError('')}
}
