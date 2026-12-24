import { onScopeDispose } from 'vue'
import { useDialog, type DialogReactive } from 'naive-ui'

/** Only explicit positive click resolves true. Close/escape/navigation never
 * authorise writes, and repeated clicks cannot share a pending approval. */
export function useRiskConfirm() {
  const dialog=useDialog()
  let pending:{finish:(accepted:boolean)=>void;instance?:DialogReactive}|undefined
  onScopeDispose(()=>{
    const current=pending
    current?.finish(false)
    current?.instance?.destroy()
  })
  return (title:string,content:string,positiveText='确认'):Promise<boolean>=>{
    if(pending) return Promise.resolve(false)
    return new Promise(resolve=>{
      const current={finish:(accepted:boolean)=>{
        if(pending!==current) return
        pending=undefined
        resolve(accepted)
      }} as NonNullable<typeof pending>
      pending=current
      current.instance=dialog.warning({
        title,content,positiveText,negativeText:'取消',
        onPositiveClick:()=>current.finish(true),onNegativeClick:()=>current.finish(false),
        onClose:()=>current.finish(false),onEsc:()=>current.finish(false),
        onMaskClick:()=>current.finish(false),onAfterLeave:()=>current.finish(false)
      })
    })
  }
}
