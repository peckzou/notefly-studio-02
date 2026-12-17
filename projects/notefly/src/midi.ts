import {useLanguage, message, type Message} from './Language'
import { useCallback, useEffect, useRef, useState } from 'react'

export function useMidi(onNote: (key:number) => void, onRelease?: (key:number) => void, reset?:()=>void) {
  const {t}=useLanguage()
  const callback = useRef({onNote,onRelease,reset})
  const [access,setAccess] = useState<MIDIAccess>()
  const [status,setStatus] = useState<Message>('')
  const [pending,setPending] = useState(false)
  const enabled = Boolean(access)
  useEffect(() => { callback.current = {onNote,onRelease,reset} })
  useEffect(() => {
    if (!access) return
    let devices: MIDIInput[] = []
    function receive(event: MIDIMessageEvent) {
      const data = event.data
      if (!data || data.length<3) return
      const command=data[0] & 0xf0
      if (command===0x90 && data[2]>0) callback.current.onNote(data[1])
      else if(command===0x80 || (command===0x90 && !data[2])) callback.current.onRelease?.(data[1])
      else if(command===0xb0 && [120,123].includes(data[1])) callback.current.reset?.()
    }
    function detach() {
      for (const d of devices) d.removeEventListener('midimessage',receive)
    }
    function refresh() {
      callback.current.reset?.()
      detach()
      devices = Array.from(access!.inputs.values()).filter(d => d.state === 'connected')
      for (const d of devices) d.addEventListener('midimessage',receive)
      setStatus(devices.length ? message('已连接 {0} 台设备，需弹对八度',devices.length) : '等待接入键盘，可继续使用屏幕按键')
    }
    refresh()
    access.addEventListener('statechange',refresh)
    return () => {
      access.removeEventListener('statechange',refresh)
      detach()
    }
  },[access])

  const toggle = useCallback(async () => {
    if (pending) return
    if (enabled) {
      callback.current.reset?.()
      setAccess(undefined)
      setStatus('')
    } else if (!navigator.requestMIDIAccess) {
      setStatus('当前环境不支持，请使用支持 MIDI 的浏览器')
    } else {
      setPending(true)
      try {
        const a = await navigator.requestMIDIAccess({sysex:false})
        setAccess(a)
      } catch {
        setStatus('未获 MIDI 访问权限，仍可使用屏幕按键')
      } finally { setPending(false) }
    }
  },[enabled,pending])
  return {enabled, toggle, pending, status:t(pending?'请在浏览器中允许 MIDI 输入':status) }
}
export type MidiControl = ReturnType<typeof useMidi>
